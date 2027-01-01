"""Tests use their own database, created here, so they never touch development data."""

import os
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.orm import Session

from fieldops_api.config import Settings
from fieldops_api.database import Base
from fieldops_api.identity.passwords import hash_password
from fieldops_api.main import create_app
from fieldops_api.models import Role, User

SERVER_URL = os.environ.get(
    "TEST_SERVER_URL", "postgresql+psycopg://fieldops:fieldops@127.0.0.1:5434/fieldops"
)
TEST_DATABASE = "fieldops_test"


ROOT = Path(__file__).resolve().parents[1]
PASSWORD = "correct horse battery"


@pytest.fixture(scope="session")
def test_database_url() -> str:
    """An empty database built by the real migrations."""
    engine = create_engine(
        SERVER_URL, isolation_level="AUTOCOMMIT", connect_args={"connect_timeout": 5}
    )
    with engine.connect() as connection:
        connection.execute(text(f"DROP DATABASE IF EXISTS {TEST_DATABASE} WITH (FORCE)"))
        connection.execute(text(f"CREATE DATABASE {TEST_DATABASE}"))
    engine.dispose()
    url = make_url(SERVER_URL).set(database=TEST_DATABASE).render_as_string(hide_password=False)
    config = Config(ROOT / "alembic.ini")
    config.attributes["database_url"] = url
    command.upgrade(config, "head")
    return url


@pytest.fixture
def app(test_database_url: str) -> Iterator[FastAPI]:
    application = create_app(
        Settings(
            environment="test",
            database_url=SecretStr(test_database_url),
            web_origin="http://web.test",
        )
    )
    yield application
    tables = ", ".join(table.name for table in Base.metadata.sorted_tables)
    with application.state.engine.begin() as connection:
        connection.execute(text(f"TRUNCATE {tables}"))
    application.state.engine.dispose()


@pytest.fixture
def db(app: FastAPI) -> Iterator[Session]:
    with Session(app.state.engine) as session:
        yield session


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return TestClient(app)


AddUser = Callable[..., User]
SignIn = Callable[[User], TestClient]


@pytest.fixture
def add_user(db: Session) -> AddUser:
    password_hash = hash_password(PASSWORD)

    def add(name: str = "Tunde", role: Role = Role.TECHNICIAN, is_active: bool = True) -> User:
        user = User(
            email=f"{name.lower()}@fieldops.test",
            name=name,
            role=role,
            password_hash=password_hash,
            is_active=is_active,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        db.expunge(user)
        return user

    return add


@pytest.fixture
def sign_in(app: FastAPI) -> SignIn:
    """A separate browser for each person."""

    def start(user: User) -> TestClient:
        browser = TestClient(app)
        response = browser.post("/auth/sign-in", json={"email": user.email, "password": PASSWORD})
        assert response.status_code == 200
        return browser

    return start
