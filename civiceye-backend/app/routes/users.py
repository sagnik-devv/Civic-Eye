from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.user_schema import AdminUpdateUserSchema
from app.utils.pagination import paginate_query
from app.utils.responses import success_response

users_bp = Blueprint("users", __name__, url_prefix="/api/v1/users")


@users_bp.get("")
@require_auth
@require_roles("administrator", "super_admin")
def list_users():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    role = request.args.get("role")

    query = User.query.order_by(User.created_at.desc())
    if role:
        query = query.filter_by(role=role)

    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Users retrieved.",
        data={"users": [u.to_dict() for u in items]},
        meta=meta,
    )


@users_bp.patch("/<user_id>")
@require_auth
@require_roles("administrator", "super_admin")
def admin_update_user(user_id: str):
    if user_id == g.current_user.id:
        raise AppError(
            "Administrators cannot modify their own role or account status.",
            "FORBIDDEN",
            403,
        )

    target = User.query.filter_by(id=user_id).first()
    if not target:
        raise AppError("User not found.", "NOT_FOUND", 404)

    if target.role == "super_admin" and g.current_user.role != "super_admin":
        raise AppError("Cannot modify a super_admin account.", "FORBIDDEN", 403)

    data = AdminUpdateUserSchema.model_validate(request.get_json(silent=True) or {})
    prev = {"role": target.role, "account_status": target.account_status}

    if data.role is not None:
        if data.role == "administrator" and g.current_user.role != "super_admin":
            raise AppError("Only super_admin can assign administrator role.", "FORBIDDEN", 403)
        target.role = data.role
    if data.account_status is not None:
        target.account_status = data.account_status
    if data.district_id is not None:
        target.district_id = data.district_id
    if data.authority_id is not None:
        target.authority_id = data.authority_id

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="user.admin_update",
            entity_type="user",
            entity_id=target.id,
            previous_values=prev,
            new_values={"role": target.role, "account_status": target.account_status},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()

    return success_response(message="User updated.", data={"user": target.to_dict()})
