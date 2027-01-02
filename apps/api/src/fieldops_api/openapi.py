"""Writes the API's description, from which the apps' TypeScript types are generated."""

import json
from pathlib import Path

from pydantic import SecretStr

from fieldops_api.config import Settings
from fieldops_api.main import create_app

TARGET = Path(__file__).resolve().parents[4] / "packages" / "api-types" / "openapi.json"


def describe() -> str:
    # Describing the API needs no database, so this address is never used.
    settings = Settings(environment="test", database_url=SecretStr("postgresql://unused/unused"))
    return json.dumps(create_app(settings).openapi(), indent=2) + "\n"


if __name__ == "__main__":
    TARGET.write_text(describe(), encoding="utf-8", newline="\n")
