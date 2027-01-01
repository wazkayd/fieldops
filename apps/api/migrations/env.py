"""Runs database migrations against DATABASE_URL."""

from logging.config import fileConfig

from alembic import context

from fieldops_api import models  # noqa: F401  (registers the tables)
from fieldops_api.config import get_settings
from fieldops_api.database import Base, build_engine

if context.config.config_file_name is not None:
    fileConfig(context.config.config_file_name, disable_existing_loggers=False)


def run_migrations() -> None:
    # Tests pass the address of their own database.
    url = context.config.attributes.get("database_url")
    engine = build_engine(url or get_settings().database_url.get_secret_value())
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


if context.is_offline_mode():
    raise SystemExit("Offline migrations are not supported: run against a database.")
run_migrations()
