from fastapi import HTTPException


class ApiError(HTTPException):
    """Standardized error: { error: { code, message, meta? } }"""

    def __init__(self, status_code: int, code: str, message: str, meta: dict | None = None):
        detail = {"error": {"code": code, "message": message}}
        if meta:
            detail["error"]["meta"] = meta
        super().__init__(status_code=status_code, detail=detail)


def validation_error(message: str, meta: dict | None = None) -> ApiError:
    return ApiError(400, "VALIDATION_ERROR", message, meta)


def too_long(message: str, limit: int, actual: int) -> ApiError:
    return ApiError(400, "TOO_LONG", message, {"limit": limit, "actual": actual})


def invalid_credentials() -> ApiError:
    return ApiError(401, "INVALID_CREDENTIALS", "이메일 또는 비밀번호가 일치하지 않습니다")


def token_expired() -> ApiError:
    return ApiError(401, "TOKEN_EXPIRED", "인증이 만료되었습니다")


def forbidden(message: str = "권한이 없습니다") -> ApiError:
    return ApiError(403, "FORBIDDEN", message)


def not_owner(message: str = "본인 메시지만 삭제 가능") -> ApiError:
    return ApiError(403, "NOT_OWNER", message)


def not_found(message: str = "해당 항목을 찾을 수 없습니다") -> ApiError:
    return ApiError(404, "NOT_FOUND", message)


def email_taken() -> ApiError:
    return ApiError(409, "EMAIL_TAKEN", "이미 가입된 이메일입니다")


def conflict(code: str, message: str) -> ApiError:
    return ApiError(409, code, message)
