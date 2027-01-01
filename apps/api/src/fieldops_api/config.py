"""Settings, read from environment variables (and apps/api/.env during development)."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    # Errors must not echo the rejected value: it could be a connection string.
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore", hide_input_in_errors=True)

    environment: Literal["development", "test", "production"] = "development"
    # SecretStr keeps the password out of logs and error messages.
    database_url: SecretStr

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, value: SecretStr) -> SecretStr:
        """Hosts hand out postgres:// or postgresql:// addresses; SQLAlchemy needs the driver."""
        url = value.get_secret_value()
        for prefix in ("postgresql+psycopg://", "postgresql://", "postgres://"):
            if url.startswith(prefix):
                return SecretStr("postgresql+psycopg://" + url.removeprefix(prefix))
        raise ValueError("DATABASE_URL must be a PostgreSQL address")


@lru_cache
def get_settings() -> Settings:
    return Settings()
