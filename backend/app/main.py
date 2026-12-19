from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

import app.models  # noqa: F401
from app.api.routers import demo, dictionaries, external, reports, resident
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.exceptions import DomainError
from app.seed import seed_database_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(bind=engine)
    if settings.auto_seed_on_startup:
        with SessionLocal() as db:
            seed_database_if_empty(db)
    yield


def create_app() -> FastAPI:
    application = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(DomainError)
    async def handle_domain_error(
        _request: Request,
        exc: DomainError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "code": exc.code,
                "message": exc.message,
                "fieldErrors": exc.field_errors,
            },
        )

    @application.exception_handler(RequestValidationError)
    async def handle_request_validation_error(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        field_errors: dict[str, str] = {}
        for err in exc.errors():
            loc = [str(part) for part in err.get("loc", ()) if part != "body"]
            field_name = ".".join(loc) if loc else "form"
            field_errors[field_name] = err.get("msg", "Nieprawidłowa wartość pola")

        return JSONResponse(
            status_code=422,
            content={
                "code": "VALIDATION",
                "message": "Błąd walidacji danych wejściowych.",
                "fieldErrors": field_errors,
            },
        )

    @application.get("/api/health", tags=["system"])
    def health_check() -> dict[str, str]:
        return {"status": "ok"}

    application.include_router(dictionaries.router, prefix="/api")
    application.include_router(external.router, prefix="/api")
    application.include_router(reports.router, prefix="/api")
    application.include_router(demo.router, prefix="/api")
    application.include_router(resident.router, prefix="/api")

    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    application.mount(
        "/api/zdjecia", StaticFiles(directory=settings.uploads_dir), name="zdjecia"
    )

    return application


app = create_app()