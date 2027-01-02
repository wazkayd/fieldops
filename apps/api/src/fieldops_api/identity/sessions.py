"""Sign-in sessions: a random token the client holds, of which only a hash is stored."""

import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from fieldops_api.models import User, UserSession

WEB_LIFETIME = timedelta(days=7)
PHONE_LIFETIME = timedelta(days=30)


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(db: Session, user: User, lifetime: timedelta) -> tuple[str, datetime]:
    now = datetime.now(UTC)
    # Tidy this person's finished sessions while we are here.
    db.execute(
        delete(UserSession).where(UserSession.user_id == user.id, UserSession.expires_at <= now)
    )
    token = secrets.token_urlsafe(32)
    expires_at = now + lifetime
    db.add(UserSession(user_id=user.id, token_hash=_hash(token), expires_at=expires_at))
    return token, expires_at


def find_session(db: Session, token: str) -> UserSession | None:
    """The live session for a token, if its owner may still sign in."""
    return db.scalar(
        select(UserSession)
        .join(UserSession.user)
        .where(
            UserSession.token_hash == _hash(token),
            UserSession.expires_at > datetime.now(UTC),
            User.is_active,
        )
    )


def end_session(db: Session, session_id: uuid.UUID) -> None:
    db.execute(delete(UserSession).where(UserSession.id == session_id))


def end_sessions(db: Session, user_id: uuid.UUID, *, keep: uuid.UUID | None = None) -> None:
    query = delete(UserSession).where(UserSession.user_id == user_id)
    if keep is not None:
        query = query.where(UserSession.id != keep)
    db.execute(query)
