from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.authority import Authority
from app.models.complaint import Complaint
from app.models.complaint_assignment import ComplaintAssignment
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.staff import Staff
from app.models.user import User
from app.schemas.complaint_schema import StatusTransitionSchema
from app.services import analytics_service
from app.services.assignment_service import (
    get_staff_active_workload,
    manual_assign_complaint,
    recommend_staff_for_complaint,
)
from app.services.complaint_service import transition_complaint_status
from app.utils.pagination import paginate_query
from app.utils.responses import success_response
from app.utils.security import hash_password, verify_password

admin_portal_bp = Blueprint("admin_portal", __name__, url_prefix="/api/v1/admin")


# --- Admin Complaints & Assignment ---

@admin_portal_bp.get("/complaints")
@require_auth
@require_roles("administrator", "super_admin")
def admin_list_complaints():
    query = Complaint.query.order_by(Complaint.created_at.desc())
    district_id = request.args.get("district_id")
    status = request.args.get("status")
    assignment_status = request.args.get("assignment_status")
    search = (request.args.get("search") or "").strip()

    if district_id:
        query = query.filter_by(district_id=district_id)
    if status:
        query = query.filter_by(status=status)
    if assignment_status:
        query = query.filter_by(assignment_status=assignment_status)
    if search:
        like = f"%{search}%"
        query = query.filter(
            Complaint.complaint_number.ilike(like)
            | Complaint.title.ilike(like)
            | Complaint.locality.ilike(like)
        )

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Admin complaints retrieved.",
        data={"complaints": [c.to_dict() for c in items]},
        meta=meta,
    )


@admin_portal_bp.get("/complaints/unassigned")
@require_auth
@require_roles("administrator", "super_admin")
def admin_unassigned_complaints():
    query = Complaint.query.filter_by(assignment_status="UNASSIGNED").order_by(Complaint.created_at.desc())
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Unassigned complaints retrieved.",
        data={"complaints": [c.to_dict() for c in items]},
        meta=meta,
    )


@admin_portal_bp.get("/complaints/<complaint_id>")
@require_auth
@require_roles("administrator", "super_admin")
def admin_get_complaint(complaint_id: str):
    complaint = Complaint.query.filter_by(id=complaint_id).first()
    if not complaint:
        raise AppError("Complaint not found.", "NOT_FOUND", 404)

    assignments = (
        ComplaintAssignment.query.filter_by(complaint_id=complaint.id)
        .order_by(ComplaintAssignment.assigned_at.desc())
        .all()
    )
    timeline = (
        ComplaintStatusHistory.query.filter_by(complaint_id=complaint.id)
        .order_by(ComplaintStatusHistory.created_at.asc())
        .all()
    )
    return success_response(
        message="Complaint detail retrieved.",
        data={
            "complaint": complaint.to_dict(),
            "assignments": [a.to_dict() for a in assignments],
            "timeline": [t.to_dict() for t in timeline],
        },
    )


@admin_portal_bp.post("/complaints/<complaint_id>/assign")
@admin_portal_bp.post("/complaints/<complaint_id>/reassign")
@require_auth
@require_roles("administrator", "super_admin")
def admin_assign_complaint(complaint_id: str):
    complaint = Complaint.query.filter_by(id=complaint_id).first()
    if not complaint:
        raise AppError("Complaint not found.", "NOT_FOUND", 404)

    body = request.get_json(silent=True) or {}
    staff_id = body.get("staff_id")
    reason = (body.get("reason") or "").strip() or "Assigned by administrator."
    if not staff_id:
        raise AppError("staff_id is required for assignment.", "VALIDATION_ERROR", 422)

    assignment = manual_assign_complaint(
        complaint=complaint,
        actor=g.current_user,
        staff_id=staff_id,
        reason=reason,
        authority_id=body.get("authority_id"),
        department_id=body.get("department_id"),
        ip_address=request.remote_addr,
    )
    return success_response(
        message="Complaint assigned successfully.",
        data={"complaint": complaint.to_dict(), "assignment": assignment.to_dict()},
    )


@admin_portal_bp.patch("/complaints/<complaint_id>/status")
@require_auth
@require_roles("administrator", "super_admin")
def admin_update_status(complaint_id: str):
    complaint = Complaint.query.filter_by(id=complaint_id).first()
    if not complaint:
        raise AppError("Complaint not found.", "NOT_FOUND", 404)

    data = StatusTransitionSchema.model_validate(request.get_json(silent=True) or {})
    updated = transition_complaint_status(
        complaint=complaint,
        actor=g.current_user,
        new_status=data.new_status,
        remarks=data.remarks,
        authority_id=data.authority_id,
        department_id=data.department_id,
        priority=data.priority,
        ip_address=request.remote_addr,
    )
    return success_response(message="Complaint status updated.", data={"complaint": updated.to_dict()})


# --- Admin Profile ---

@admin_portal_bp.get("/profile")
@require_auth
@require_roles("administrator", "super_admin")
def get_admin_profile():
    return success_response(
        message="Administrator profile retrieved.",
        data={"profile": g.current_user.to_dict()},
    )


@admin_portal_bp.patch("/profile")
@require_auth
@require_roles("administrator", "super_admin")
def update_admin_profile():
    body = request.get_json(silent=True) or {}
    user = g.current_user
    if body.get("full_name"):
        user.full_name = body["full_name"].strip()
    if "phone_number" in body:
        user.phone_number = body["phone_number"]
    if "designation" in body:
        user.designation = body["designation"]
    if "profile_photo_url" in body:
        user.profile_photo_url = body["profile_photo_url"]
    db.session.commit()
    return success_response(
        message="Administrator profile updated.",
        data={"profile": user.to_dict()},
    )


@admin_portal_bp.post("/profile/change-password")
@require_auth
@require_roles("administrator", "super_admin")
def admin_change_password():
    body = request.get_json(silent=True) or {}
    current_pw = body.get("current_password") or ""
    new_pw = body.get("new_password") or ""
    if not verify_password(current_pw, g.current_user.password_hash):
        raise AppError("Current password is incorrect.", "INVALID_CREDENTIALS", 401)
    if len(new_pw) < 8:
        raise AppError("New password must be at least 8 characters.", "VALIDATION_ERROR", 422)
    g.current_user.password_hash = hash_password(new_pw)
    db.session.commit()
    return success_response(message="Password changed successfully.")


# --- Admin Overview & Analytics ---

@admin_portal_bp.get("/dashboard/overview")
@require_auth
@require_roles("administrator", "super_admin")
def admin_dashboard_overview():
    district_id = request.args.get("district_id")
    base = Complaint.query
    if district_id:
        base = base.filter_by(district_id=district_id)

    total = base.count()
    new_count = base.filter(Complaint.status.in_(["SUBMITTED", "AI_ANALYSED"])).count()
    pending_verification = base.filter(Complaint.status.in_(["SUBMITTED", "AI_ANALYSED", "UNDER_REVIEW"])).count()
    unassigned = base.filter(Complaint.assignment_status == "UNASSIGNED").count()
    assigned = base.filter(Complaint.assignment_status == "ASSIGNED").count()
    in_progress = base.filter(Complaint.status == "IN_PROGRESS").count()
    resolved = base.filter(Complaint.status.in_(["RESOLVED", "CLOSED"])).count()

    total_citizens = User.query.filter_by(role="citizen").count()
    total_staff = Staff.query.filter_by(is_active=True).count()
    active_authorities = Authority.query.filter_by(verification_status="verified").count()
    rt = analytics_service.get_average_resolution_hours(district_id=district_id)

    return success_response(
        message="Admin overview retrieved.",
        data={
            "overview": {
                "total_complaints": total,
                "new_complaints": new_count,
                "pending_verification": pending_verification,
                "unassigned_complaints": unassigned,
                "assigned_complaints": assigned,
                "in_progress_complaints": in_progress,
                "resolved_complaints": resolved,
                "total_citizens": total_citizens,
                "total_staff": total_staff,
                "active_authorities": active_authorities,
                "average_resolution_hours": rt["average_hours"],
            }
        },
    )


@admin_portal_bp.get("/analytics/complaints")
@require_auth
@require_roles("administrator", "super_admin")
def admin_analytics_complaints():
    district_id = request.args.get("district_id")
    return success_response(
        message="Admin complaint analytics retrieved.",
        data=analytics_service.get_overview_metrics(district_id=district_id),
    )


@admin_portal_bp.get("/analytics/staff")
@require_auth
@require_roles("administrator", "super_admin")
def admin_analytics_staff():
    staff_rows = Staff.query.all()
    performance = []
    for s in staff_rows:
        active = get_staff_active_workload(s.id)
        resolved = Complaint.query.filter(
            Complaint.assigned_staff_id == s.id,
            Complaint.status.in_(["RESOLVED", "CLOSED"]),
        ).count()
        performance.append(
            {
                "staff_id": s.id,
                "full_name": s.user.full_name if s.user else None,
                "designation": s.designation,
                "department_name": s.department.department_name if s.department else None,
                "district_name": s.district.district_name if s.district else None,
                "availability_status": s.availability_status,
                "active_workload": active,
                "resolved_complaints": resolved,
            }
        )
    return success_response(message="Staff performance retrieved.", data={"staff": performance})


@admin_portal_bp.get("/analytics/departments")
@require_auth
@require_roles("administrator", "super_admin")
def admin_analytics_departments():
    return success_response(
        message="Department analytics retrieved.",
        data={"departments": analytics_service.get_department_workload()},
    )


@admin_portal_bp.get("/analytics/districts")
@require_auth
@require_roles("administrator", "super_admin")
def admin_analytics_districts():
    return success_response(
        message="District analytics retrieved.",
        data={"districts": analytics_service.get_district_breakdown()},
    )


@admin_portal_bp.get("/analytics/resolution-time")
@require_auth
@require_roles("administrator", "super_admin")
def admin_analytics_resolution_time():
    return success_response(
        message="Resolution time analytics retrieved.",
        data=analytics_service.get_average_resolution_hours(),
    )


@admin_portal_bp.get("/citizens")
@require_auth
@require_roles("administrator", "super_admin")
def admin_list_citizens():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 25, type=int)
    query = User.query.filter_by(role="citizen").order_by(User.created_at.desc())
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Registered citizens retrieved.",
        data={"citizens": [u.to_dict() for u in items]},
        meta=meta,
    )


assignments_bp = Blueprint("assignments", __name__, url_prefix="/api/v1/assignments")


@assignments_bp.post("/recommend")
@require_auth
@require_roles("administrator", "super_admin")
def recommend_assignment():
    body = request.get_json(silent=True) or {}
    complaint_id = (body.get("complaint_id") or "").strip()
    if not complaint_id:
        raise AppError("complaint_id is required.", "VALIDATION_ERROR", 422)
    complaint = db.session.get(Complaint, complaint_id)
    if not complaint:
        raise AppError("Complaint not found.", "NOT_FOUND", 404)
    return success_response(
        message="Staff recommendations retrieved.",
        data=recommend_staff_for_complaint(complaint),
    )
