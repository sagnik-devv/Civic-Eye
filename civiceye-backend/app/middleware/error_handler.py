from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from werkzeug.exceptions import HTTPException

from app.utils.responses import error_response


class AppError(Exception):
    def __init__(
        self,
        message: str,
        code: str = "APP_ERROR",
        status_code: int = 400,
        details=None,
    ):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}


def register_error_handlers(app):
    @app.errorhandler(AppError)
    def handle_app_error(exc: AppError):
        return error_response(
            message=exc.message,
            code=exc.code,
            details=exc.details,
            status_code=exc.status_code,
        )

    @app.errorhandler(ValidationError)
    def handle_pydantic_error(exc: ValidationError):
        return error_response(
            message="Validation failed",
            code="VALIDATION_ERROR",
            details={"errors": exc.errors()},
            status_code=422,
        )

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(_exc: IntegrityError):
        return error_response(
            message="A database constraint was violated (e.g., duplicate email or invalid reference).",
            code="CONFLICT",
            status_code=409,
        )

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        code_map = {
            400: "BAD_REQUEST",
            401: "UNAUTHENTICATED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            405: "METHOD_NOT_ALLOWED",
            429: "RATE_LIMIT_EXCEEDED",
        }
        return error_response(
            message=exc.description or exc.name,
            code=code_map.get(exc.code, "HTTP_ERROR"),
            status_code=exc.code or 500,
        )

    @app.errorhandler(Exception)
    def handle_unexpected_error(exc: Exception):
        app.logger.error("Unhandled backend exception: %s", type(exc).__name__)
        return error_response(
            message="An internal server error occurred.",
            code="INTERNAL_SERVER_ERROR",
            status_code=500,
        )
