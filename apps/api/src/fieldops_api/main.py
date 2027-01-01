from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from fieldops_api.config import Settings, get_settings
from fieldops_api.database import build_engine
from fieldops_api.health.routes import router as health_router


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    engine = build_engine(settings.database_url.get_secret_value())

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        engine.dispose()

    app = FastAPI(title="FieldOps API", version="0.1.0", lifespan=lifespan)
    app.state.engine = engine
    app.include_router(health_router)
    return app
