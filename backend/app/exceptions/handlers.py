import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Base exception
# ---------------------------------------------------------------------------

class AppException(Exception):
    """Base application exception that all domain errors inherit from."""

    status_code: int = 500
    detail: str = "An application error occurred"
    error_code: str = "APP_ERROR"

    def __init__(self, detail: str | None = None, **kwargs: Any) -> None:
        self.detail = detail or self.__class__.detail
        super().__init__(self.detail)


# ---------------------------------------------------------------------------
# Concrete exceptions
# ---------------------------------------------------------------------------

class ValidationError(AppException):
    status_code: int = 400
    detail: str = "Validation error"
    error_code: str = "VALIDATION_ERROR"


class NotFoundError(AppException):
    status_code: int = 404
    detail: str = "Resource not found"
    error_code: str = "NOT_FOUND"


class DuplicateError(AppException):
    status_code: int = 409
    detail: str = "Resource already exists"
    error_code: str = "DUPLICATE"


class AuthorizationError(AppException):
    status_code: int = 403
    detail: str = "Forbidden"
    error_code: str = "FORBIDDEN"


class ConflictError(AppException):
    status_code: int = 409
    detail: str = "Conflict"
    error_code: str = "CONFLICT"


class InternalError(AppException):
    status_code: int = 500
    detail: str = "Internal server error"
    error_code: str = "INTERNAL_ERROR"


# ---------------------------------------------------------------------------
# Handler registration
# ---------------------------------------------------------------------------

def register_exception_handlers(app: FastAPI) -> None:
    """Attach custom exception handlers to the FastAPI application."""

    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail, "error_code": exc.error_code},
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled exception: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error", "error_code": "INTERNAL_ERROR"},
        )
