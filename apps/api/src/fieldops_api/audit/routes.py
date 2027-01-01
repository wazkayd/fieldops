from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Query
from pydantic import BaseModel
from sqlalchemy import select

from fieldops_api.dependencies import Administrator, Database
from fieldops_api.models import AuditEvent

router = APIRouter(prefix="/audit-events", tags=["audit"])


class AuditEventOut(BaseModel):
    id: int
    occurred_at: datetime
    actor_name: str
    action: str
    subject_label: str
    details: dict[str, Any]


class AuditPage(BaseModel):
    items: list[AuditEventOut]
    # Pass as `before` to get older entries. Null on the last page.
    next_before: int | None


@router.get("")
def list_audit_events(
    _: Administrator,
    db: Database,
    before: Annotated[int | None, Query(ge=1)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> AuditPage:
    query = select(AuditEvent).order_by(AuditEvent.id.desc()).limit(limit + 1)
    if before is not None:
        query = query.where(AuditEvent.id < before)
    rows = list(db.scalars(query))
    page = rows[:limit]
    return AuditPage(
        items=[
            AuditEventOut(
                id=event.id,
                occurred_at=event.occurred_at,
                actor_name=event.actor.name,
                action=event.action,
                subject_label=event.subject_label,
                details=event.details,
            )
            for event in page
        ],
        next_before=page[-1].id if len(rows) > limit else None,
    )
