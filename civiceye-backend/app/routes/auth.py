from datetime import datetime, timedelta, timezone
from flask import Blueprint, g, request
from flask_jwt_extended import create_access_token

from app.extensions import db, limiter
from app.middleware.authentication import require_auth
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth_schema import (
    ForgotPasswordSchema,
    LoginSchema,
    RefreshSchema,
    RegisterSchema,
    ResetPasswordSchema,
    VerifyEmailSchema,
)
from app.schemas.user_schema import UpdateProfileSchema
from app.utils.responses import success_response
from app.utils.security import (
    generate_secure_token,
    hash_password,
    hash_token,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")


def _utcnow():
    return datetime.now(timezone.utc)


def _issue_tokens(user: User) -> dict:
    access_token = create_access_token(
        identity=user.id,
        additional_claims={"role": user.role, "district_id": user.district_id},
    )
    raw_refresh = generate_secure_token(40)
    refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        expires_at=_utcnow() + timedelta(days=7),
    )
    db.session.add(refresh_record)
    return {"access_token": access_token, "refresh_token": raw_refresh}


@auth_bp.post("/register")
@limiter.limit("10 per minute")
def register():
    data = RegisterSchema.model_validate(request.get_json(silent=True) or {})
    existing = User.query.filter_by(email=data.email.lower()).first()
    if existing:
        raise AppError("An account with this email already exists.", "CONFLICT", 409)

    raw_verify_token = generate_secure_token(24)
    user = User(
        full_name=data.full_name.strip(),
        email=data.email.lower(),
        phone_number=data.phone_number,
        password_hash=hash_password(data.password),
        role="citizen",
        preferred_language=data.preferred_language,
        district_id=data.district_id,
        account_status="active",
        email_verified=False,
        email_verification_token_hash=hash_token(raw_verify_token),
    )
    db.session.add(user)
    db.session.flush()

    tokens = _issue_tokens(user)
    db.session.add(
        AuditLog(
            user_id=user.id,
            action="auth.register",
            entity_type="user",
            entity_id=user.id,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()

    return success_response(
        message="Account registered successfully.",
        data={"user": user.to_dict(), **tokens},
        status_code=201,
    )


@auth_bp.post("/login")
@limiter.limit("15 per minute")
def login():
    data = LoginSchema.model_validate(request.get_json(silent=True) or {})
    user = User.query.filter_by(email=data.email.lower()).first()

    if not user:
        raise AppError("Invalid email or password.", "INVALID_CREDENTIALS", 401)

    now = _utcnow()
    if user.locked_until and user.locked_until.replace(tzinfo=timezone.utc) > now:
        raise AppError(
            "Account temporarily locked due to repeated failed login attempts.",
            "ACCOUNT_LOCKED",
            429,
        )

    if not verify_password(data.password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= 5:
            user.locked_until = now + timedelta(minutes=15)
        db.session.commit()
        raise AppError("Invalid email or password.", "INVALID_CREDENTIALS", 401)

    if user.account_status != "active":
        raise AppError("Account is not active.", "ACCOUNT_INACTIVE", 403)

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    tokens = _issue_tokens(user)

    db.session.add(
        AuditLog(
            user_id=user.id,
            action="auth.login",
            entity_type="user",
            entity_id=user.id,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()

    return success_response(
        message="Login successful.",
        data={"user": user.to_dict(), **tokens},
    )


@auth_bp.post("/refresh")
@limiter.limit("30 per minute")
def refresh():
    data = RefreshSchema.model_validate(request.get_json(silent=True) or {})
    token_hash = hash_token(data.refresh_token)
    record = RefreshToken.query.filter_by(token_hash=token_hash).first()

    now = _utcnow()
    if (
        not record
        or record.revoked_at is not None
        or record.expires_at.replace(tzinfo=timezone.utc) <= now
    ):
        raise AppError("Refresh token is invalid or expired.", "INVALID_TOKEN", 401)

    user = User.query.filter_by(id=record.user_id).first()
    if not user or user.account_status != "active":
        raise AppError("User account is inactive.", "UNAUTHENTICATED", 401)

    # Rotate refresh token
    record.revoked_at = now
    tokens = _issue_tokens(user)
    db.session.commit()

    return success_response(message="Token refreshed.", data=tokens)


@auth_bp.post("/logout")
@require_auth
def logout():
    body = request.get_json(silent=True) or {}
    raw_refresh = body.get("refresh_token")
    if raw_refresh:
        record = RefreshToken.query.filter_by(
            token_hash=hash_token(raw_refresh), user_id=g.current_user.id
        ).first()
        if record and not record.revoked_at:
            record.revoked_at = _utcnow()
            db.session.commit()
    return success_response(message="Logged out successfully.")


@auth_bp.post("/forgot-password")
@limiter.limit("5 per minute")
def forgot_password():
    data = ForgotPasswordSchema.model_validate(request.get_json(silent=True) or {})
    user = User.query.filter_by(email=data.email.lower()).first()
    if user:
        raw_token = generate_secure_token(24)
        user.password_reset_token_hash = hash_token(raw_token)
        user.password_reset_expires_at = _utcnow() + timedelta(hours=1)
        db.session.commit()
    # Always return generic message to avoid user enumeration
    return success_response(
        message="If an account with that email exists, password reset instructions have been prepared."
    )


@auth_bp.post("/reset-password")
@limiter.limit("5 per minute")
def reset_password():
    data = ResetPasswordSchema.model_validate(request.get_json(silent=True) or {})
    token_hash = hash_token(data.token)
    user = User.query.filter_by(password_reset_token_hash=token_hash).first()

    now = _utcnow()
    if (
        not user
        or not user.password_reset_expires_at
        or user.password_reset_expires_at.replace(tzinfo=timezone.utc) <= now
    ):
        raise AppError("Reset token is invalid or expired.", "INVALID_TOKEN", 400)

    user.password_hash = hash_password(data.new_password)
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None
    # Revoke all active refresh tokens
    RefreshToken.query.filter_by(user_id=user.id, revoked_at=None).update(
        {"revoked_at": now}
    )
    db.session.commit()
    return success_response(message="Password has been reset successfully.")


@auth_bp.post("/verify-email")
def verify_email():
    data = VerifyEmailSchema.model_validate(request.get_json(silent=True) or {})
    user = User.query.filter_by(
        email_verification_token_hash=hash_token(data.token)
    ).first()
    if not user:
        raise AppError("Invalid verification token.", "INVALID_TOKEN", 400)

    user.email_verified = True
    user.email_verification_token_hash = None
    db.session.commit()
    return success_response(message="Email verified successfully.")


@auth_bp.get("/me")
@require_auth
def get_me():
    return success_response(
        message="Profile retrieved.",
        data={"user": g.current_user.to_dict()},
    )


@auth_bp.patch("/me")
@require_auth
def update_me():
    data = UpdateProfileSchema.model_validate(request.get_json(silent=True) or {})
    user = g.current_user
    if data.full_name is not None:
        user.full_name = data.full_name.strip()
    if data.phone_number is not None:
        user.phone_number = data.phone_number
    if data.preferred_language is not None:
        user.preferred_language = data.preferred_language
    if data.district_id is not None:
        user.district_id = data.district_id
    db.session.commit()

    return success_response(
        message="Profile updated.",
        data={"user": user.to_dict()},
    )
