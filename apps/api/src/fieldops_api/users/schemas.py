import uuid
from datetime import datetime
from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
)

from fieldops_api.models import Role

MIN_PASSWORD = 12


def _clean_email(value: object) -> object:
    return value.strip().lower() if isinstance(value, str) else value


def _check_email(value: str) -> str:
    # Only a typing check: whether the address works is known once something is sent to it.
    name, at, domain = value.partition("@")
    if (
        not name
        or not at
        or "." not in domain.strip(".")
        or "@" in domain
        or " " in value
        or not value.isprintable()
    ):
        raise ValueError("Enter an email address, such as name@example.com.")
    return value


def _check_password(value: str) -> str:
    if len(value) < MIN_PASSWORD:
        raise ValueError(f"Use at least {MIN_PASSWORD} characters.")
    return value


def _check_name(value: str) -> str:
    if not value or not value.isprintable():
        raise ValueError("Enter a name.")
    return value


Email = Annotated[
    str, BeforeValidator(_clean_email), AfterValidator(_check_email), Field(max_length=254)
]
NewPassword = Annotated[str, AfterValidator(_check_password), Field(max_length=128)]
Name = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=100), AfterValidator(_check_name)
]


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    name: str
    role: Role
    is_active: bool
    created_at: datetime


class UserCreate(BaseModel):
    email: Email
    name: Name
    role: Role
    password: NewPassword


class UserUpdate(BaseModel):
    """The editable details, as they should be afterwards."""

    name: Name
    role: Role
    is_active: bool


class PasswordReset(BaseModel):
    password: NewPassword
