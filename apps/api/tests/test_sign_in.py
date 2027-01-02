from datetime import UTC, datetime, timedelta

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from fieldops_api.config import Settings
from fieldops_api.main import create_app
from fieldops_api.models import User, UserSession
from tests.conftest import PASSWORD, AddUser, SignIn

NEW_PASSWORD = "a different long password"


def credentials(user: User, password: str = PASSWORD) -> dict[str, str]:
    return {"email": user.email, "password": password}


def test_website_sign_in_and_out(client: TestClient, db: Session, add_user: AddUser) -> None:
    user = add_user()
    assert client.get("/auth/me").status_code == 401

    response = client.post("/auth/sign-in", json=credentials(user))
    assert response.status_code == 200
    assert response.json()["name"] == "Tunde"
    assert "password" not in response.text
    cookie = response.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie
    assert client.get("/auth/me").json()["role"] == "technician"

    token = client.cookies["fieldops_session"]
    assert db.scalars(select(UserSession.token_hash)).one() != token  # only a hash is kept

    assert client.post("/auth/sign-out").status_code == 204
    # The session is gone on the server, not just forgotten by the browser.
    client.cookies.set("fieldops_session", token)
    assert client.get("/auth/me").status_code == 401


def test_phone_sign_in(client: TestClient, add_user: AddUser) -> None:
    response = client.post("/auth/phone/sign-in", json=credentials(add_user()))
    assert response.status_code == 200
    assert "set-cookie" not in response.headers
    headers = {"Authorization": f"Bearer {response.json()['token']}"}
    assert client.get("/auth/me", headers=headers).status_code == 200
    assert client.post("/auth/sign-out", headers=headers).status_code == 204
    assert client.get("/auth/me", headers=headers).status_code == 401


def test_email_is_not_case_sensitive(client: TestClient, add_user: AddUser) -> None:
    add_user()
    body = {"email": " Tunde@FieldOps.test ", "password": PASSWORD}
    assert client.post("/auth/sign-in", json=body).status_code == 200


def test_failures_do_not_reveal_who_has_an_account(client: TestClient, add_user: AddUser) -> None:
    user = add_user()
    inactive = add_user("Former", is_active=False)
    answers = [
        client.post("/auth/sign-in", json=body)
        for body in (
            credentials(user, "wrong password"),
            {"email": "nobody@fieldops.test", "password": PASSWORD},
            credentials(inactive),
        )
    ]
    assert {answer.status_code for answer in answers} == {401}
    assert len({answer.text for answer in answers}) == 1


def test_guessing_is_stopped_per_account(client: TestClient, add_user: AddUser) -> None:
    user, other = add_user(), add_user("Amina")
    for _ in range(5):
        wrong = client.post("/auth/sign-in", json=credentials(user, "guess"))
        assert wrong.status_code == 401
    # Even the right password must now wait, on the phone route too.
    assert client.post("/auth/sign-in", json=credentials(user)).status_code == 429
    assert client.post("/auth/phone/sign-in", json=credentials(user)).status_code == 429
    assert client.post("/auth/sign-in", json=credentials(other)).status_code == 200


def test_guessing_from_many_addresses_is_stopped(test_database_url: str, add_user: AddUser) -> None:
    user = add_user()
    settings = Settings(
        environment="test", database_url=SecretStr(test_database_url), trusted_proxies=1
    )
    with TestClient(create_app(settings)) as client:
        answers = [
            client.post(
                "/auth/sign-in",
                json=credentials(user, "guess"),
                headers={"X-Forwarded-For": f"10.0.0.{number}"},
            ).status_code
            for number in range(51)
        ]
    assert answers == [401] * 50 + [429]


def test_a_database_outage_is_explained_and_does_not_use_up_attempts() -> None:
    settings = Settings(
        environment="test", database_url=SecretStr("postgresql://nobody:x@127.0.0.1:1/none")
    )
    with TestClient(create_app(settings)) as client:
        for _ in range(6):
            response = client.post(
                "/auth/sign-in", json={"email": "admin@fieldops.test", "password": "anything"}
            )
            assert response.status_code == 503
            assert "cannot reach its database" in response.json()["detail"]


def test_signing_out_twice_is_not_an_error(
    client: TestClient, add_user: AddUser, sign_in: SignIn
) -> None:
    browser = sign_in(add_user())
    assert browser.post("/auth/sign-out").status_code == 204
    assert browser.post("/auth/sign-out").status_code == 204
    assert client.post("/auth/sign-out").status_code == 204


def test_successful_sign_ins_are_not_throttled(client: TestClient, add_user: AddUser) -> None:
    user = add_user()
    for _ in range(7):
        assert client.post("/auth/sign-in", json=credentials(user)).status_code == 200


def test_expired_session_is_refused(db: Session, add_user: AddUser, sign_in: SignIn) -> None:
    browser = sign_in(add_user())
    db.execute(update(UserSession).values(expires_at=datetime.now(UTC) - timedelta(seconds=1)))
    db.commit()
    assert browser.get("/auth/me").status_code == 401


def test_changing_password_signs_out_other_devices(
    client: TestClient, add_user: AddUser, sign_in: SignIn
) -> None:
    user = add_user()
    here, elsewhere = sign_in(user), sign_in(user)
    wrong = here.post(
        "/auth/change-password",
        json={"current_password": "not this", "new_password": NEW_PASSWORD},
    )
    assert wrong.status_code == 400
    changed = here.post(
        "/auth/change-password", json={"current_password": PASSWORD, "new_password": NEW_PASSWORD}
    )
    assert changed.status_code == 204
    assert here.get("/auth/me").status_code == 200
    assert elsewhere.get("/auth/me").status_code == 401
    assert client.post("/auth/sign-in", json=credentials(user)).status_code == 401
    assert client.post("/auth/sign-in", json=credentials(user, NEW_PASSWORD)).status_code == 200


def test_validation_errors_do_not_repeat_the_password(add_user: AddUser, sign_in: SignIn) -> None:
    response = sign_in(add_user()).post(
        "/auth/change-password", json={"current_password": PASSWORD, "new_password": "hunter2"}
    )
    assert response.status_code == 422
    assert response.json()["fields"] == {"new_password": "Use at least 12 characters."}
    assert "hunter2" not in response.text


def test_other_websites_cannot_send_changes(
    app: FastAPI, client: TestClient, add_user: AddUser
) -> None:
    body = credentials(add_user())
    for origin in ("http://evil.test", "null", "http://web.test.evil.test"):
        refused = client.post("/auth/sign-in", json=body, headers={"Origin": origin})
        assert refused.status_code == 403
    allowed = client.post("/auth/sign-in", json=body, headers={"Origin": "http://web.test"})
    assert allowed.status_code == 200
    assert allowed.headers["cache-control"] == "no-store"
