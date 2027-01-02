import uuid
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from fieldops_api.models import AuditEvent, Role, User
from tests.conftest import PASSWORD, AddUser, SignIn

NEW = {
    "email": "New.Person@fieldops.test",
    "name": " New Person ",
    "role": "technician",
    "password": "a long enough password",
}


@pytest.fixture
def admin(add_user: AddUser) -> User:
    return add_user("Admin", Role.ADMINISTRATOR)


ADMIN_ONLY = [
    ("GET", "/users"),
    ("POST", "/users"),
    ("PUT", f"/users/{uuid.uuid4()}"),
    ("POST", f"/users/{uuid.uuid4()}/reset-password"),
    ("GET", "/audit-events"),
]


@pytest.mark.parametrize(("method", "path"), ADMIN_ONLY)
def test_only_administrators_are_allowed(
    method: str, path: str, client: TestClient, add_user: AddUser, sign_in: SignIn
) -> None:
    assert client.request(method, path, json={}).status_code == 401
    for role in (Role.TECHNICIAN, Role.DISPATCHER):
        browser = sign_in(add_user(role.value, role))
        assert browser.request(method, path, json={}).status_code == 403


def test_create_user_and_sign_in_as_them(admin: User, client: TestClient, sign_in: SignIn) -> None:
    browser = sign_in(admin)
    created = browser.post("/users", json=NEW)
    assert created.status_code == 201
    assert created.json()["email"] == "new.person@fieldops.test"
    assert created.json()["name"] == "New Person"
    duplicate = browser.post("/users", json=NEW | {"email": "NEW.person@fieldops.test"})
    assert duplicate.status_code == 409
    assert len(browser.get("/users").json()) == 2

    body = {"email": "new.person@fieldops.test", "password": NEW["password"]}
    assert client.post("/auth/sign-in", json=body).status_code == 200


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("email", "not an email"),
        ("email", "a\u0000@b.test"),
        ("name", "   "),
        ("name", "a\u0000b"),
        ("role", "owner"),
        ("password", "short"),
    ],
)
def test_invalid_details_name_the_field(
    field: str, value: str, admin: User, sign_in: SignIn
) -> None:
    response = sign_in(admin).post("/users", json=NEW | {field: value})
    assert response.status_code == 422
    assert list(response.json()["fields"]) == [field]


def test_deactivating_signs_out_at_once(admin: User, add_user: AddUser, sign_in: SignIn) -> None:
    user = add_user()
    theirs = sign_in(user)
    change = {"name": user.name, "role": user.role, "is_active": False}
    assert sign_in(admin).put(f"/users/{user.id}", json=change).status_code == 200
    assert theirs.get("/auth/me").status_code == 401


def test_role_change_applies_to_open_sessions(
    admin: User, add_user: AddUser, sign_in: SignIn
) -> None:
    other = add_user("Other", Role.ADMINISTRATOR)
    theirs = sign_in(other)
    assert theirs.get("/users").status_code == 200
    change = {"name": other.name, "role": "dispatcher", "is_active": True}
    assert sign_in(admin).put(f"/users/{other.id}", json=change).status_code == 200
    assert theirs.get("/users").status_code == 403


def test_reset_password_signs_out(admin: User, add_user: AddUser, sign_in: SignIn) -> None:
    user = add_user()
    theirs, browser = sign_in(user), sign_in(admin)
    body = {"password": "a brand new password"}
    assert browser.post(f"/users/{user.id}/reset-password", json=body).status_code == 204
    assert theirs.get("/auth/me").status_code == 401
    assert browser.post(f"/users/{admin.id}/reset-password", json=body).status_code == 409


def test_administrators_cannot_lock_themselves_out(admin: User, sign_in: SignIn) -> None:
    browser = sign_in(admin)
    own = {"name": "Renamed", "role": "administrator", "is_active": True}
    for change in ({"role": "technician"}, {"is_active": False}):
        assert browser.put(f"/users/{admin.id}", json=own | change).status_code == 409
    assert browser.put(f"/users/{admin.id}", json=own).json()["name"] == "Renamed"


def test_two_administrators_cannot_remove_each_other(
    admin: User, add_user: AddUser, sign_in: SignIn, db: Session
) -> None:
    other = add_user("Other", Role.ADMINISTRATOR)
    pairs = [(sign_in(admin), other), (sign_in(other), admin)]

    def demote(pair: tuple[TestClient, User]) -> int:
        browser, target = pair
        change = {"name": target.name, "role": "technician", "is_active": True}
        return browser.put(f"/users/{target.id}", json=change).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(demote, pairs)) == [200, 403]
    left = db.scalar(select(func.count()).where(User.role == Role.ADMINISTRATOR))
    assert left == 1


def test_unknown_user(admin: User, sign_in: SignIn) -> None:
    change = {"name": "X", "role": "technician", "is_active": True}
    assert sign_in(admin).put(f"/users/{uuid.uuid4()}", json=change).status_code == 404


def test_changes_are_recorded_without_passwords(admin: User, db: Session, sign_in: SignIn) -> None:
    browser = sign_in(admin)
    user = browser.post("/users", json=NEW).json()
    same = {"name": "New Person", "role": "technician", "is_active": True}
    browser.put(f"/users/{user['id']}", json=same)  # changes nothing, so records nothing
    browser.put(f"/users/{user['id']}", json=same | {"role": "dispatcher"})
    browser.post(f"/users/{user['id']}/reset-password", json={"password": PASSWORD})

    first = browser.get("/audit-events?limit=2").json()
    assert [item["action"] for item in first["items"]] == ["user.password_reset", "user.updated"]
    assert first["items"][1]["details"] == {"role": {"from": "technician", "to": "dispatcher"}}
    assert first["items"][1]["actor_name"] == "Admin"
    rest = browser.get(f"/audit-events?limit=2&before={first['next_before']}").json()
    assert [item["action"] for item in rest["items"]] == ["user.created"]
    assert rest["next_before"] is None
    assert not any("password" in str(event.details) for event in db.scalars(select(AuditEvent)))
