"""Rules every request and response follows."""

import logging
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.exc import OperationalError

logger = logging.getLogger("uvicorn.error")

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


class Problem(BaseModel):
    """Every error has this shape. `fields` names the inputs that need correcting."""

    detail: str
    fields: dict[str, str] | None = None


def validation_problem(_: Request, error: Exception) -> JSONResponse:
    # FastAPI's default answer repeats what was sent, which could be a password.
    assert isinstance(error, RequestValidationError)  # noqa: S101
    fields: dict[str, str] = {}
    for item in error.errors():
        name = str(item["loc"][-1])
        fields.setdefault(name, item["msg"].removeprefix("Value error, "))
    return JSONResponse(
        Problem(detail="Some details need correcting.", fields=fields).model_dump(), 422
    )


def database_problem(_: Request, error: Exception) -> JSONResponse:
    assert isinstance(error, OperationalError)  # noqa: S101
    # Only the driver's own message: SQLAlchemy's also lists the values that were sent.
    logger.error("The database could not be used: %s", error.orig)
    return JSONResponse(
        Problem(
            detail="FieldOps cannot reach its database. Please try again in a few minutes."
        ).model_dump(),
        503,
    )


def install_http_rules(app: FastAPI, web_origin: str) -> None:
    app.add_exception_handler(RequestValidationError, validation_problem)
    app.add_exception_handler(OperationalError, database_problem)

    @app.middleware("http")
    async def protect(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        # A forged request is sent by the victim's own browser, which always adds Origin to it.
        # The phone app is not a browser and sends none.
        origin = request.headers.get("origin")
        if request.method not in SAFE_METHODS and origin is not None and origin != web_origin:
            return JSONResponse(Problem(detail="This website may not do that.").model_dump(), 403)
        response = await call_next(request)
        # Answers depend on who is signed in, so nothing in between may keep a copy.
        response.headers.setdefault("Cache-Control", "no-store")
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response
