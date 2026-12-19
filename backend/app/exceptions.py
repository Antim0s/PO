from typing import Literal

ApiErrorCode = Literal["VALIDATION", "FORBIDDEN", "NOT_FOUND"]


class DomainError(Exception):
    def __init__(
        self,
        code: ApiErrorCode,
        status_code: int,
        message: str,
        field_errors: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.code: ApiErrorCode = code
        self.status_code = status_code
        self.message = message
        self.field_errors: dict[str, str] = field_errors or {}


class DomainValidationError(DomainError):
    def __init__(
        self,
        message: str,
        field_errors: dict[str, str] | None = None,
    ) -> None:
        super().__init__(
            code="VALIDATION",
            status_code=422,
            message=message,
            field_errors=field_errors,
        )


class ForbiddenError(DomainError):
    def __init__(self, message: str) -> None:
        super().__init__(
            code="FORBIDDEN",
            status_code=403,
            message=message,
        )


class NotFoundError(DomainError):
    def __init__(self, message: str) -> None:
        super().__init__(
            code="NOT_FOUND",
            status_code=404,
            message=message,
        )