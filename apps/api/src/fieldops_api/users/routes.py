"""Staff accounts, managed by administrators."""

import uuid

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from fieldops_api.audit.service import record
from fieldops_api.dependencies import Administrator, Database
from fieldops_api.identity.passwords import hash_password
from fieldops_api.identity.sessions import end_sessions
from fieldops_api.models import Role, User
from fieldops_api.users.schemas import PasswordReset, UserCreate, UserOut, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("")
def list_users(_: Administrator, db: Database) -> list[UserOut]:
    users = db.scalars(select(User).order_by(User.is_active.desc(), User.name, User.id))
    return [UserOut.model_validate(user) for user in users]


@router.post("", status_code=201)
def create_user(new: UserCreate, admin: Administrator, db: Database) -> UserOut:
    user = User(
        id=uuid.uuid4(),
        email=new.email,
        name=new.name,
        role=new.role,
        password_hash=hash_password(new.password),
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        raise HTTPException(409, "Someone already has this email address.") from None
    record(
        db,
        actor=admin,
        action="user.created",
        subject_id=user.id,
        subject_label=user.name,
        details={"email": user.email, "role": user.role},
    )
    db.commit()
    return UserOut.model_validate(user)


def _lock_for_change(db: Session, admin: User, user_id: uuid.UUID) -> User:
    """Locks the administrators and the account being changed, always in the same order, and
    checks again that the person asking is still one. Two administrators removing each other at
    the same moment therefore cannot leave the organisation with none."""
    rows = db.scalars(
        select(User)
        .where((User.role == Role.ADMINISTRATOR) | (User.id.in_([admin.id, user_id])))
        .order_by(User.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    by_id = {user.id: user for user in rows}
    actor = by_id[admin.id]
    if not actor.is_active or actor.role is not Role.ADMINISTRATOR:
        raise HTTPException(403, "Your role does not allow this.")
    if user_id not in by_id:
        raise HTTPException(404, "This account does not exist.")
    return by_id[user_id]


@router.put("/{user_id}")
def update_user(
    user_id: uuid.UUID, wanted: UserUpdate, admin: Administrator, db: Database
) -> UserOut:
    user = _lock_for_change(db, admin, user_id)
    if user.id == admin.id and (wanted.role is not user.role or not wanted.is_active):
        raise HTTPException(
            409,
            "You cannot change your own role or deactivate yourself. Ask another administrator.",
        )
    changes = {
        field: {"from": getattr(user, field), "to": value}
        for field, value in wanted.model_dump().items()
        if getattr(user, field) != value
    }
    if changes:
        for field, change in changes.items():
            setattr(user, field, change["to"])
        if not user.is_active:
            end_sessions(db, user.id)
        record(
            db,
            actor=admin,
            action="user.updated",
            subject_id=user.id,
            subject_label=user.name,
            details=changes,
        )
        db.commit()
    return UserOut.model_validate(user)


@router.post("/{user_id}/reset-password", status_code=204)
def reset_password(
    user_id: uuid.UUID, reset: PasswordReset, admin: Administrator, db: Database
) -> None:
    """Signs the person out everywhere. Administrators change their own password in Account,
    which asks for the current one."""
    user = _lock_for_change(db, admin, user_id)
    if user.id == admin.id:
        raise HTTPException(409, "Change your own password from your account page.")
    user.password_hash = hash_password(reset.password)
    end_sessions(db, user.id)
    record(
        db,
        actor=admin,
        action="user.password_reset",
        subject_id=user.id,
        subject_label=user.name,
    )
    db.commit()
