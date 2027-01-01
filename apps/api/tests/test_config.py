import pytest
from pydantic import SecretStr, ValidationError

from fieldops_api.config import Settings


@pytest.mark.parametrize("scheme", ["postgres", "postgresql", "postgresql+psycopg"])
def test_accepts_the_address_formats_hosts_use(scheme: str) -> None:
    settings = Settings(database_url=SecretStr(f"{scheme}://user:pw@db.test/app?sslmode=require"))
    assert (
        settings.database_url.get_secret_value()
        == "postgresql+psycopg://user:pw@db.test/app?sslmode=require"
    )


def test_password_is_hidden_when_settings_are_printed() -> None:
    settings = Settings(database_url=SecretStr("postgresql://user:hunter2@db.test/app"))
    assert "hunter2" not in repr(settings)


def test_rejects_another_database_without_revealing_the_password(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DATABASE_URL", "mysql://user:hunter2@db.test/app")
    with pytest.raises(ValidationError) as error:
        Settings()
    assert "hunter2" not in str(error.value)
