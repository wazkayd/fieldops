"""Tests use their own database, created here, so they never touch development data."""

import os
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, make_url, text

from fieldops_api.config import Settings
from fieldops_api.main import create_app

SERVER_URL = os.environ.get(
    "TEST_SERVER_URL", "postgresql+psycopg://fieldops:fieldops@localhost:5434/fieldops"
)
TEST_DATABASE = "fieldops_test"


@pytest.fixture(scope="session")
def test_database_url() -> str:
    engine = create_engine(
        SERVER_URL, isolation_level="AUTOCOMMIT", connect_args={"connect_timeout": 5}
    )
    with engine.connect() as connection:
        connection.execute(text(f"DROP DATABASE IF EXISTS {TEST_DATABASE} WITH (FORCE)"))
        connection.execute(text(f"CREATE DATABASE {TEST_DATABASE}"))
    engine.dispose()
    return make_url(SERVER_URL).set(database=TEST_DATABASE).render_as_string(hide_password=False)


@pytest.fixture
def client(test_database_url: str) -> Iterator[TestClient]:
    settings = Settings(environment="test", database_url=SecretStr(test_database_url))
    with TestClient(create_app(settings)) as test_client:
        yield test_client
