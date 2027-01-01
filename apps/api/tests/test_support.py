"""Throttling, caller addresses, seeding, cookies in production and the API description."""

import pytest
from fastapi import Request
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.orm import Session

from fieldops_api.config import Settings
from fieldops_api.identity.routes import client_address
from fieldops_api.identity.throttle import Throttle
from fieldops_api.main import create_app
from fieldops_api.models import User
from fieldops_api.openapi import TARGET, describe
from fieldops_api.seed import SeedSettings, seed
from tests.conftest import PASSWORD, AddUser


def test_throttle_allows_attempts_again_after_the_window() -> None:
    now = 0.0
    throttle = Throttle(limit=2, window_seconds=10, clock=lambda: now)
    assert [throttle.attempt("a") for _ in range(3)] == [True, True, False]
    assert throttle.attempt("b")
    now = 10.0
    assert throttle.attempt("a")
    throttle.succeeded("a")
    assert [throttle.attempt("a") for _ in range(3)] == [True, True, False]


@pytest.mark.parametrize(
    ("trusted", "forwarded", "expected"),
    [
        (0, "1.1.1.1", "9.9.9.9"),  # header ignored
        (1, "6.6.6.6, 1.1.1.1", "1.1.1.1"),  # 6.6.6.6 was made up by the caller
        (2, "6.6.6.6, 1.1.1.1, 10.0.0.1", "1.1.1.1"),
        (2, "1.1.1.1", "1.1.1.1"),
        (1, "", "9.9.9.9"),
    ],
)
def test_client_address(trusted: int, forwarded: str, expected: str) -> None:
    request = Request(
        {
            "type": "http",
            "client": ("9.9.9.9", 1),
            "headers": [(b"x-forwarded-for", forwarded.encode())],
        }
    )
    settings = Settings(database_url=SecretStr("postgresql://x/y"), trusted_proxies=trusted)
    assert client_address(request, settings) == expected


def seed_settings(password: str) -> SeedSettings:
    return SeedSettings(
        seed_admin_email="Boss@fieldops.test",
        seed_admin_password=SecretStr(password),
        seed_staff_password=SecretStr(password),
    )


def test_seeding_twice_changes_nothing(db: Session) -> None:
    assert len(seed(db, seed_settings("local-only-password"), production=False)) == 6
    before = {email: hashed for email, hashed in db.execute(select(User.email, User.password_hash))}
    assert "boss@fieldops.test" in before
    assert seed(db, seed_settings("another password"), production=False) == []
    assert {
        email: hashed for email, hashed in db.execute(select(User.email, User.password_hash))
    } == before


def test_seeding_production_refuses_the_example_passwords(db: Session) -> None:
    with pytest.raises(SystemExit):
        seed(db, seed_settings("local-only-password"), production=True)
    assert db.scalars(select(User)).all() == []


def test_production_cookie_is_https_only(test_database_url: str, add_user: AddUser) -> None:
    user = add_user()
    app = create_app(Settings(environment="production", database_url=SecretStr(test_database_url)))
    with TestClient(app, base_url="https://api.test") as client:
        response = client.post("/auth/sign-in", json={"email": user.email, "password": PASSWORD})
        cookie = response.headers["set-cookie"]
        assert cookie.startswith("__Host-fieldops_session=")
        assert "Secure" in cookie and "Domain" not in cookie
        assert client.get("/auth/me").status_code == 200


def test_api_description_is_up_to_date() -> None:
    assert TARGET.read_text(encoding="utf-8") == describe(), "Run `npm run api:types`"
