from functools import wraps
from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.models.user import User
from app.utils.responses import error_response


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        user = User.query.filter_by(id=user_id).first()
        if not user or user.account_status != "active":
            return error_response(
                message="User account is inactive or does not exist.",
                code="UNAUTHENTICATED",
                status_code=401,
            )
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def optional_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        try:
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
            g.current_user = User.query.filter_by(id=user_id).first() if user_id else None
        except Exception:
            g.current_user = None
        return fn(*args, **kwargs)

    return wrapper
