from datetime import datetime

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from fieldops_api.audit.service import record
from fieldops_api.config import Settings
from fieldops_api.dependencies import (
    AppSettings,
    CurrentSession,
    CurrentUser,
    Database,
    OptionalSession,
    cookie_name,
)
from fieldops_api.identity.passwords import hash_password, verify_password
from fieldops_api.identity.sessions import (
    PHONE_LIFETIME,
    WEB_LIFETIME,
    end_session,
    end_sessions,
    start_session,
)
from fieldops_api.identity.throttle import Throttle
from fieldops_api.models import User
from fieldops_api.users.schemas import Email, NewPassword, UserOut

router = APIRouter(prefix="/auth", tags=["sign-in"])

WINDOW_SECONDS = 15 * 60
ATTEMPTS_PER_ACCOUNT = 5  # from one address
ATTEMPTS_PER_ADDRESS = 30
# From anywhere, in case someone finds a way to look like many addresses.
ATTEMPTS_PER_ACCOUNT_ANYWHERE = 50


class Credentials(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=128)


class PhoneSession(BaseModel):
    token: str
    expires_at: datetime
    user: UserOut


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: NewPassword


def client_address(request: Request, settings: Settings) -> str:
    """Each proxy appends the address it was called from, so count back from the end: anything
    earlier was written by the caller and cannot be trusted."""
    direct = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for", "")
    chain = [part.strip() for part in forwarded.split(",") if part.strip()]
    if settings.trusted_proxies == 0 or not chain:
        return direct
    return chain[-min(settings.trusted_proxies, len(chain))]


def _check_credentials(
    request: Request, db: Session, settings: Settings, credentials: Credentials
) -> User:
    # Looked up first, so that attempts made while the database is down do not count.
    user = db.scalar(select(User).where(User.email == credentials.email))
    address = client_address(request, settings)
    limits: list[tuple[Throttle, str]] = [
        (request.app.state.account_throttle, f"{address} {credentials.email}"),
        (request.app.state.address_throttle, address),
        (request.app.state.anywhere_throttle, credentials.email),
    ]
    if not all(throttle.attempt(key) for throttle, key in limits):
        raise HTTPException(429, "Too many attempts. Wait 15 minutes and try again.")

    valid = verify_password(user.password_hash if user else None, credentials.password)
    if user is None or not valid or not user.is_active:
        # One answer for every case, so it does not reveal who has an account.
        raise HTTPException(401, "The email or password is not correct.")
    for throttle, key in limits:
        throttle.succeeded(key)
    return user


@router.post("/sign-in")
def sign_in(
    credentials: Credentials,
    request: Request,
    response: Response,
    db: Database,
    settings: AppSettings,
) -> UserOut:
    """Website sign-in: the session goes into a cookie that page scripts cannot read."""
    user = _check_credentials(request, db, settings, credentials)
    token, expires_at = start_session(db, user, WEB_LIFETIME)
    db.commit()
    response.set_cookie(
        cookie_name(settings),
        token,
        expires=expires_at,
        httponly=True,
        secure=settings.environment == "production",
        samesite="lax",
        path="/",
    )
    return UserOut.model_validate(user)


@router.post("/phone/sign-in")
def phone_sign_in(
    credentials: Credentials, request: Request, db: Database, settings: AppSettings
) -> PhoneSession:
    """Phone sign-in: the app keeps the token in the phone's secure storage."""
    user = _check_credentials(request, db, settings, credentials)
    token, expires_at = start_session(db, user, PHONE_LIFETIME)
    db.commit()
    return PhoneSession(token=token, expires_at=expires_at, user=UserOut.model_validate(user))


@router.post("/sign-out", status_code=204)
def sign_out(
    session: OptionalSession, response: Response, db: Database, settings: AppSettings
) -> None:
    """Also succeeds when the session had already ended: the person is signed out either way."""
    if session is not None:
        end_session(db, session.id)
        db.commit()
    response.delete_cookie(
        cookie_name(settings),
        httponly=True,
        secure=settings.environment == "production",
        samesite="lax",
        path="/",
    )


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.post("/change-password", status_code=204)
def change_password(
    change: PasswordChange, session: CurrentSession, request: Request, db: Database
) -> None:
    """Also signs this person out everywhere else."""
    user = session.user
    throttle: Throttle = request.app.state.account_throttle
    key = f"change-password {user.id}"
    if not throttle.attempt(key):
        raise HTTPException(429, "Too many attempts. Wait 15 minutes and try again.")
    if not verify_password(user.password_hash, change.current_password):
        raise HTTPException(400, "Your current password is not correct.")
    throttle.succeeded(key)
    user.password_hash = hash_password(change.new_password)
    end_sessions(db, user.id, keep=session.id)
    record(
        db,
        actor=user,
        action="user.password_changed",
        subject_id=user.id,
        subject_label=user.name,
    )
    db.commit()
