import uuid
from typing import Any

from sqlalchemy.orm import Session

from fieldops_api.models import AuditEvent, User


def record(
    db: Session,
    *,
    actor: User,
    action: str,
    subject_id: uuid.UUID,
    subject_label: str,
    details: dict[str, Any] | None = None,
) -> None:
    """Adds to the caller's transaction, so a change and its history are saved together."""
    db.add(
        AuditEvent(
            actor_id=actor.id,
            action=action,
            subject_id=subject_id,
            subject_label=subject_label,
            details=details or {},
        )
    )
