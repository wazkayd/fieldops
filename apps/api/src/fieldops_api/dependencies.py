"""What routes can ask for: a database session, and the signed-in person with the right role."""

from collections.abc import Callable, Iterator
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from fieldops_api.config import Settings
from fieldops_api.identity.sessions import find_session
from fieldops_api.models import Role, User, UserSession


def get_db(request: Request) -> Iterator[Session]:
    with Session(request.app.state.engine, expire_on_commit=False) as db:
        yield db


def app_settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


Database = Annotated[Session, Depends(get_db)]
AppSettings = Annotated[Settings, Depends(app_settings)]


def cookie_name(settings: Settings) -> str:
    # Browsers accept a __Host- cookie only over HTTPS and only from this exact site.
    return "__Host-fieldops_session" if settings.environment == "production" else "fieldops_session"


def optional_session(request: Request, db: Database, settings: AppSettings) -> UserSession | None:
    """The website sends its session in a cookie, the phone app in an Authorization header."""
    scheme, _, header_token = request.headers.get("authorization", "").partition(" ")
    token = (
        header_token if scheme.lower() == "bearer" else request.cookies.get(cookie_name(settings))
    )
    return find_session(db, token) if token else None


OptionalSession = Annotated[UserSession | None, Depends(optional_session)]


def current_session(session: OptionalSession) -> UserSession:
    if session is None:
        raise HTTPException(401, "Please sign in.")
    return session


CurrentSession = Annotated[UserSession, Depends(current_session)]


def current_user(session: CurrentSession) -> User:
    return session.user


CurrentUser = Annotated[User, Depends(current_user)]


def require_role(*roles: Role) -> Callable[[User], User]:
    def check(user: CurrentUser) -> User:
        if user.role not in roles:
            raise HTTPException(403, "Your role does not allow this.")
        return user

    return check


Administrator = Annotated[User, Depends(require_role(Role.ADMINISTRATOR))]
