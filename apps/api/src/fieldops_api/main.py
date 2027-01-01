from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from fieldops_api.audit.routes import router as audit_router
from fieldops_api.config import Settings, get_settings
from fieldops_api.database import build_engine
from fieldops_api.health.routes import router as health_router
from fieldops_api.http import Problem, install_http_rules
from fieldops_api.identity.routes import (
    ATTEMPTS_PER_ACCOUNT,
    ATTEMPTS_PER_ACCOUNT_ANYWHERE,
    ATTEMPTS_PER_ADDRESS,
    WINDOW_SECONDS,
)
from fieldops_api.identity.routes import router as identity_router
from fieldops_api.identity.throttle import Throttle
from fieldops_api.users.routes import router as users_router


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    engine = build_engine(settings.database_url.get_secret_value())

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        engine.dispose()

    app = FastAPI(title="FieldOps API", version="0.1.0", lifespan=lifespan)
    app.state.settings = settings
    app.state.engine = engine
    app.state.account_throttle = Throttle(ATTEMPTS_PER_ACCOUNT, WINDOW_SECONDS)
    app.state.address_throttle = Throttle(ATTEMPTS_PER_ADDRESS, WINDOW_SECONDS)
    app.state.anywhere_throttle = Throttle(ATTEMPTS_PER_ACCOUNT_ANYWHERE, WINDOW_SECONDS)
    install_http_rules(app, settings.web_origin)
    app.include_router(health_router)
    for router in (identity_router, users_router, audit_router):
        app.include_router(router, responses={"4XX": {"model": Problem}, 422: {"model": Problem}})
    return app
