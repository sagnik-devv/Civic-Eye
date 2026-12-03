from datetime import datetime, timedelta, timezone
from flask import Blueprint, g, request
from flask_jwt_extended import create_access_token

from app.extensions import db, limiter
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth_schema import LoginSchema, RefreshSchema
from app.utils.responses import success_response
from app.utils.security import generate_secure_token, hash_token, verify_password

admin_auth_bp = Blueprint("admin_auth", __name__, url_prefix="/api/v1/admin/auth")


def _utcnow():
    return datetime.now(timezone.utc)


def _issue_admin_tokens(user: User) -> dict:
    access_token = create_access_token(
        identity=user.id,
        additional_claims={"role": user.role, "district_id": user.district_id},
    )
    raw_refresh = generate_secure_token(40)
    db.session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw_refresh),
            expires_at=_utcnow() + timedelta(days=7),
        )
    )
    return {"access_token": access_token, "refresh_token": raw_refresh}


@admin_auth_bp.post("/login")
@limiter.limit("10 per minute")
def admin_login():
    data = LoginSchema.model_validate(request.get_json(silent=True) or {})
    user = User.query.filter_by(email=data.email.lower()).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise AppError("Invalid administrator credentials.", "INVALID_CREDENTIALS", 401)

    if user.account_status != "active":
        raise AppError("Administrator account is suspended or inactive.", "ACCOUNT_INACTIVE", 403)

    if user.role not in ("administrator", "super_admin"):
        raise AppError(
            "This portal is restricted to authorised CivicEye administrators.",
            "FORBIDDEN",
            403,
        )

    user.last_login_at = _utcnow()
    tokens = _issue_admin_tokens(user)
    db.session.add(
        AuditLog(
            user_id=user.id,
            action="admin.auth.login",
            entity_type="user",
            entity_id=user.id,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()

    return success_response(
        message="Administrator login successful.",
        data={"user": user.to_dict(), **tokens},
    )


@admin_auth_bp.get("/me")
@require_auth
@require_roles("administrator", "super_admin")
def admin_me():
    return success_response(
        message="Administrator profile retrieved.",
        data={"user": g.current_user.to_dict()},
    )


@admin_auth_bp.post("/refresh")
@limiter.limit("20 per minute")
def admin_refresh():
    data = RefreshSchema.model_validate(request.get_json(silent=True) or {})
    record = RefreshToken.query.filter_by(token_hash=hash_token(data.refresh_token)).first()
    now = _utcnow()

    if (
        not record
        or record.revoked_at is not None
        or record.expires_at.replace(tzinfo=timezone.utc) <= now
    ):
        raise AppError("Refresh token is invalid or expired.", "INVALID_TOKEN", 401)

    user = User.query.filter_by(id=record.user_id).first()
    if not user or user.account_status != "active" or user.role not in ("administrator", "super_admin"):
        raise AppError("Administrator access denied.", "FORBIDDEN", 403)

    record.revoked_at = now
    tokens = _issue_admin_tokens(user)
    db.session.commit()
    return success_response(message="Administrator token refreshed.", data=tokens)


@admin_auth_bp.post("/logout")
@require_auth
@require_roles("administrator", "super_admin")
def admin_logout():
    body = request.get_json(silent=True) or {}
    raw_refresh = body.get("refresh_token")
    if raw_refresh:
        record = RefreshToken.query.filter_by(
            token_hash=hash_token(raw_refresh), user_id=g.current_user.id
        ).first()
        if record and not record.revoked_at:
            record.revoked_at = _utcnow()
            db.session.commit()
    return success_response(message="Administrator logged out.")
