from functools import wraps
from flask import g

from app.utils.responses import error_response


def require_roles(*allowed_roles: str):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = getattr(g, "current_user", None)
            if not user:
                return error_response(
                    message="Authentication required.",
                    code="UNAUTHENTICATED",
                    status_code=401,
                )
            if user.role not in allowed_roles:
                return error_response(
                    message="You do not have permission to perform this action.",
                    code="FORBIDDEN",
                    status_code=403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator
