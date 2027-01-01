"""Creates the first administrator and fictional demo staff.

Run with `npm run db:seed`. Accounts that already exist are left exactly as they are.
"""

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from fieldops_api.config import ENV_FILE, get_settings
from fieldops_api.database import build_engine
from fieldops_api.identity.passwords import hash_password
from fieldops_api.models import Role, User
from fieldops_api.users.schemas import UserCreate

EXAMPLE_PREFIX = "local-only-"  # how the passwords in .env.example start

DEMO_STAFF = [
    ("dispatcher@fieldops.test", "Ngozi Eze", Role.DISPATCHER),
    ("tunde@fieldops.test", "Tunde Salako", Role.TECHNICIAN),
    ("amina@fieldops.test", "Amina Kareem", Role.TECHNICIAN),
    ("emeka@fieldops.test", "Emeka Dike", Role.TECHNICIAN),
    ("chioma@fieldops.test", "Chioma Nwosu", Role.TECHNICIAN),
]


class SeedSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore", hide_input_in_errors=True)

    seed_admin_email: str
    seed_admin_password: SecretStr
    seed_staff_password: SecretStr


def seed(db: Session, seed_settings: SeedSettings, *, production: bool) -> list[str]:
    """Returns the email addresses of the accounts it created."""
    admin_password = seed_settings.seed_admin_password.get_secret_value()
    staff_password = seed_settings.seed_staff_password.get_secret_value()
    if production and any(
        password.startswith(EXAMPLE_PREFIX) for password in (admin_password, staff_password)
    ):
        raise SystemExit("The example passwords are public. Set your own before seeding.")

    wanted = [
        UserCreate(
            email=seed_settings.seed_admin_email,
            name="FieldOps Administrator",
            role=Role.ADMINISTRATOR,
            password=admin_password,
        ),
        *(
            UserCreate(email=email, name=name, role=role, password=staff_password)
            for email, name, role in DEMO_STAFF
        ),
    ]
    existing = set(db.scalars(select(User.email)))
    created = [person for person in wanted if person.email not in existing]
    for person in created:
        db.add(
            User(
                email=person.email,
                name=person.name,
                role=person.role,
                password_hash=hash_password(person.password),
            )
        )
    db.commit()
    return [person.email for person in created]


def main() -> None:
    settings = get_settings()
    engine = build_engine(settings.database_url.get_secret_value())
    with Session(engine) as db:
        created = seed(
            db,
            SeedSettings(),  # values come from the environment
            production=settings.environment == "production",
        )
    engine.dispose()
    print("Created:", ", ".join(created) if created else "nothing, every account already exists")


if __name__ == "__main__":
    main()
