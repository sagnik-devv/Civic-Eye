from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.complaint import Complaint
from app.models.staff import Staff
from app.models.user import User
from app.services.assignment_service import get_staff_active_workload
from app.utils.pagination import paginate_query
from app.utils.responses import success_response
from app.utils.security import hash_password

admin_staff_bp = Blueprint("admin_staff", __name__, url_prefix="/api/v1/admin/staff")


@admin_staff_bp.get("")
@require_auth
@require_roles("administrator", "super_admin")
def list_staff():
    query = Staff.query.join(User, Staff.user_id == User.id)

    department_id = request.args.get("department_id")
    district_id = request.args.get("district_id")
    availability = request.args.get("availability_status")
    search = (request.args.get("search") or "").strip()

    if department_id:
        query = query.filter(Staff.department_id == department_id)
    if district_id:
        query = query.filter(Staff.district_id == district_id)
    if availability:
        query = query.filter(Staff.availability_status == availability)
    if search:
        like = f"%{search}%"
        query = query.filter(
            User.full_name.ilike(like)
            | User.email.ilike(like)
            | Staff.designation.ilike(like)
            | Staff.employee_id.ilike(like)
        )

    query = query.order_by(Staff.created_at.desc())
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 25, type=int)
    items, meta = paginate_query(query, page, per_page)

    return success_response(
        message="Staff records retrieved.",
        data={
            "staff": [
                s.to_dict(active_workload=get_staff_active_workload(s.id))
                for s in items
            ]
        },
        meta=meta,
    )


@admin_staff_bp.post("")
@require_auth
@require_roles("administrator", "super_admin")
def create_staff():
    body = request.get_json(silent=True) or {}
    full_name = (body.get("full_name") or "").strip()
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""
    designation = (body.get("designation") or "").strip()

    if not full_name or not email or len(password) < 8 or not designation:
        raise AppError(
            "full_name, email, password (min 8 chars), and designation are required.",
            "VALIDATION_ERROR",
            422,
        )

    if User.query.filter_by(email=email).first():
        raise AppError("An account with this email already exists.", "CONFLICT", 409)

    emp_id = (body.get("employee_id") or "").strip() or None
    if emp_id and Staff.query.filter_by(employee_id=emp_id).first():
        raise AppError("A staff member with this employee_id already exists.", "CONFLICT", 409)

    user = User(
        full_name=full_name,
        email=email,
        phone_number=(body.get("phone_number") or "").strip() or None,
        password_hash=hash_password(password),
        role="authority",
        district_id=body.get("district_id") or None,
        department_id=body.get("department_id") or None,
        authority_id=body.get("authority_id") or None,
        employee_id=emp_id,
        designation=designation,
        account_status="active",
        email_verified=True,
    )
    db.session.add(user)
    db.session.flush()

    staff = Staff(
        user_id=user.id,
        employee_id=emp_id,
        designation=designation,
        department_id=body.get("department_id") or None,
        district_id=body.get("district_id") or None,
        authority_id=body.get("authority_id") or None,
        jurisdiction=(body.get("jurisdiction") or "").strip() or None,
        availability_status=body.get("availability_status", "available"),
        maximum_active_workload=int(body.get("maximum_active_workload", 10)),
        is_active=True,
    )
    db.session.add(staff)
    db.session.flush()

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="staff.create",
            entity_type="staff",
            entity_id=staff.id,
            new_values={"email": email, "designation": designation},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()

    return success_response(
        message="Staff account created.",
        data={"staff": staff.to_dict(active_workload=0)},
        status_code=201,
    )


@admin_staff_bp.get("/<staff_id>")
@require_auth
@require_roles("administrator", "super_admin")
def get_staff(staff_id: str):
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff:
        raise AppError("Staff record not found.", "NOT_FOUND", 404)
    return success_response(
        message="Staff record retrieved.",
        data={"staff": staff.to_dict(active_workload=get_staff_active_workload(staff.id))},
    )


@admin_staff_bp.patch("/<staff_id>")
@require_auth
@require_roles("administrator", "super_admin")
def update_staff(staff_id: str):
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff:
        raise AppError("Staff record not found.", "NOT_FOUND", 404)

    body = request.get_json(silent=True) or {}
    if "full_name" in body and body["full_name"]:
        staff.user.full_name = body["full_name"].strip()
    if "phone_number" in body:
        staff.user.phone_number = body["phone_number"]
    if "designation" in body and body["designation"]:
        staff.designation = body["designation"].strip()
        staff.user.designation = staff.designation
    if "department_id" in body:
        staff.department_id = body["department_id"] or None
        staff.user.department_id = staff.department_id
    if "district_id" in body:
        staff.district_id = body["district_id"] or None
        staff.user.district_id = staff.district_id
    if "authority_id" in body:
        staff.authority_id = body["authority_id"] or None
        staff.user.authority_id = staff.authority_id
    if "jurisdiction" in body:
        staff.jurisdiction = body["jurisdiction"]
    if "maximum_active_workload" in body:
        staff.maximum_active_workload = int(body["maximum_active_workload"])
    if "is_active" in body:
        staff.is_active = bool(body["is_active"])
        staff.user.account_status = "active" if staff.is_active else "deactivated"

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="staff.update",
            entity_type="staff",
            entity_id=staff.id,
            new_values=body,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()

    return success_response(
        message="Staff record updated.",
        data={"staff": staff.to_dict(active_workload=get_staff_active_workload(staff.id))},
    )


@admin_staff_bp.delete("/<staff_id>")
@require_auth
@require_roles("administrator", "super_admin")
def deactivate_staff(staff_id: str):
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff:
        raise AppError("Staff record not found.", "NOT_FOUND", 404)

    staff.is_active = False
    staff.availability_status = "inactive"
    staff.user.account_status = "deactivated"
    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="staff.deactivate",
            entity_type="staff",
            entity_id=staff.id,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Staff account deactivated.")


@admin_staff_bp.patch("/<staff_id>/availability")
@require_auth
@require_roles("administrator", "super_admin")
def update_availability(staff_id: str):
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff:
        raise AppError("Staff record not found.", "NOT_FOUND", 404)

    body = request.get_json(silent=True) or {}
    status = body.get("availability_status")
    if status not in ("available", "busy", "unavailable", "inactive"):
        raise AppError("Invalid availability_status.", "VALIDATION_ERROR", 422)

    staff.availability_status = status
    if status == "inactive":
        staff.is_active = False
    db.session.commit()
    return success_response(
        message="Staff availability updated.",
        data={"staff": staff.to_dict(active_workload=get_staff_active_workload(staff.id))},
    )


@admin_staff_bp.get("/<staff_id>/workload")
@require_auth
@require_roles("administrator", "super_admin")
def get_workload(staff_id: str):
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff:
        raise AppError("Staff record not found.", "NOT_FOUND", 404)

    active = get_staff_active_workload(staff.id)
    resolved = Complaint.query.filter(
        Complaint.assigned_staff_id == staff.id,
        Complaint.status.in_(["RESOLVED", "CLOSED"]),
    ).count()
    return success_response(
        message="Staff workload retrieved.",
        data={
            "staff_id": staff.id,
            "active_workload": active,
            "maximum_active_workload": staff.maximum_active_workload,
            "resolved_complaints": resolved,
        },
    )


@admin_staff_bp.get("/<staff_id>/complaints")
@require_auth
@require_roles("administrator", "super_admin")
def get_staff_complaints(staff_id: str):
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff:
        raise AppError("Staff record not found.", "NOT_FOUND", 404)

    rows = (
        Complaint.query.filter_by(assigned_staff_id=staff.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    return success_response(
        message="Staff complaints retrieved.",
        data={"complaints": [c.to_dict() for c in rows]},
    )
