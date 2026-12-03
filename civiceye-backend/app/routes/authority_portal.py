from datetime import datetime, timedelta, timezone
from flask import Blueprint, g, request
from flask_jwt_extended import create_access_token

from app.extensions import db, limiter
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.complaint import Complaint
from app.models.complaint_assignment import ComplaintAssignment
from app.models.complaint_image import ComplaintImage
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.refresh_token import RefreshToken
from app.models.staff import Staff
from app.models.user import User
from app.schemas.auth_schema import LoginSchema
from app.schemas.complaint_schema import CommentSchema, StatusTransitionSchema
from app.services.complaint_service import add_comment, transition_complaint_status
from app.services.image_service import generate_signed_image_url, upload_complaint_image
from app.services.notification_service import create_notification
from app.utils.pagination import paginate_query
from app.utils.responses import success_response
from app.utils.security import generate_secure_token, hash_token, verify_password

authority_portal_bp = Blueprint("authority_portal", __name__, url_prefix="/api/v1/authority")


def _utcnow():
    return datetime.now(timezone.utc)


def _get_staff_for_user(user: User) -> Staff:
    staff = Staff.query.filter_by(user_id=user.id).first()
    if not staff:
        raise AppError("No registered staff profile is linked to this account.", "FORBIDDEN", 403)
    return staff


@authority_portal_bp.post("/auth/login")
@limiter.limit("15 per minute")
def staff_login():
    data = LoginSchema.model_validate(request.get_json(silent=True) or {})
    user = User.query.filter_by(email=data.email.lower()).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise AppError("Invalid staff credentials.", "INVALID_CREDENTIALS", 401)
    if user.account_status != "active":
        raise AppError("Staff account is inactive.", "ACCOUNT_INACTIVE", 403)
    if user.role != "authority":
        raise AppError("This portal is restricted to registered authority staff.", "FORBIDDEN", 403)

    staff = _get_staff_for_user(user)
    user.last_login_at = _utcnow()
    access_token = create_access_token(
        identity=user.id,
        additional_claims={"role": user.role, "district_id": user.district_id, "staff_id": staff.id},
    )
    raw_refresh = generate_secure_token(40)
    db.session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw_refresh),
            expires_at=_utcnow() + timedelta(days=7),
        )
    )
    db.session.commit()

    return success_response(
        message="Staff login successful.",
        data={
            "user": user.to_dict(),
            "staff": staff.to_dict(),
            "access_token": access_token,
            "refresh_token": raw_refresh,
        },
    )


@authority_portal_bp.get("/complaints")
@require_auth
@require_roles("authority")
def list_assigned_complaints():
    staff = _get_staff_for_user(g.current_user)
    query = Complaint.query.filter_by(assigned_staff_id=staff.id).order_by(Complaint.created_at.desc())

    status = request.args.get("status")
    if status:
        query = query.filter_by(status=status)

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Assigned complaints retrieved.",
        data={"complaints": [c.to_dict() for c in items]},
        meta=meta,
    )


@authority_portal_bp.get("/complaints/<complaint_id>")
@require_auth
@require_roles("authority")
def get_assigned_complaint(complaint_id: str):
    staff = _get_staff_for_user(g.current_user)
    complaint = Complaint.query.filter_by(id=complaint_id, assigned_staff_id=staff.id).first()
    if not complaint:
        raise AppError("Complaint not found or not assigned to you.", "FORBIDDEN", 403)

    images = [
        img.to_dict(signed_url=generate_signed_image_url(img.storage_key))
        for img in complaint.images.all()
    ]
    timeline = (
        ComplaintStatusHistory.query.filter_by(complaint_id=complaint.id)
        .order_by(ComplaintStatusHistory.created_at.asc())
        .all()
    )
    return success_response(
        message="Assigned complaint retrieved.",
        data={
            "complaint": complaint.to_dict(),
            "images": images,
            "timeline": [t.to_dict() for t in timeline],
        },
    )


@authority_portal_bp.post("/complaints/<complaint_id>/accept")
@require_auth
@require_roles("authority")
def accept_assignment(complaint_id: str):
    staff = _get_staff_for_user(g.current_user)
    complaint = Complaint.query.filter_by(id=complaint_id, assigned_staff_id=staff.id).first()
    if not complaint:
        raise AppError("Complaint is not assigned to you.", "FORBIDDEN", 403)

    assignment = ComplaintAssignment.query.filter_by(
        complaint_id=complaint.id,
        assigned_staff_id=staff.id,
        assignment_status="assigned",
    ).first()
    if not assignment:
        raise AppError("No pending assignment found to accept.", "CONFLICT", 409)

    now = _utcnow()
    assignment.assignment_status = "accepted"
    assignment.accepted_at = now
    complaint.assignment_status = "ACCEPTED"

    if complaint.status in ("SUBMITTED", "AI_ANALYSED", "UNDER_REVIEW", "VERIFIED"):
        prev = complaint.status
        complaint.status = "ASSIGNED"
        db.session.add(
            ComplaintStatusHistory(
                complaint_id=complaint.id,
                previous_status=prev,
                new_status="ASSIGNED",
                changed_by=g.current_user.id,
                remarks=f"Assignment accepted by {g.current_user.full_name}.",
            )
        )

    create_notification(
        user_id=complaint.citizen_id,
        complaint_id=complaint.id,
        title="Assignment Accepted",
        message=f"{g.current_user.full_name} ({staff.designation}) accepted complaint {complaint.complaint_number}.",
        notification_type="assignment_accepted",
    )
    db.session.commit()
    return success_response(
        message="Assignment accepted.",
        data={"complaint": complaint.to_dict(), "assignment": assignment.to_dict()},
    )


@authority_portal_bp.post("/complaints/<complaint_id>/reject")
@require_auth
@require_roles("authority")
def reject_assignment(complaint_id: str):
    staff = _get_staff_for_user(g.current_user)
    complaint = Complaint.query.filter_by(id=complaint_id, assigned_staff_id=staff.id).first()
    if not complaint:
        raise AppError("Complaint is not assigned to you.", "FORBIDDEN", 403)

    body = request.get_json(silent=True) or {}
    reason = (body.get("reason") or "").strip()
    if not reason:
        raise AppError("A valid reason is required to reject an assignment.", "VALIDATION_ERROR", 422)

    assignment = ComplaintAssignment.query.filter(
        ComplaintAssignment.complaint_id == complaint.id,
        ComplaintAssignment.assigned_staff_id == staff.id,
        ComplaintAssignment.assignment_status.in_(["assigned", "accepted"]),
    ).first()
    if assignment:
        assignment.assignment_status = "rejected"

    complaint.assigned_staff_id = None
    complaint.assignment_status = "UNASSIGNED"

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="staff.assignment.reject",
            entity_type="complaint",
            entity_id=complaint.id,
            new_values={"reason": reason},
            ip_address=request.remote_addr,
        )
    )
    admins = User.query.filter(User.role.in_(["administrator", "super_admin"])).all()
    for admin in admins:
        create_notification(
            user_id=admin.id,
            complaint_id=complaint.id,
            title="Assignment Rejected by Staff",
            message=f"{g.current_user.full_name} rejected {complaint.complaint_number}: {reason}",
            notification_type="assignment_rejected",
        )
    db.session.commit()
    return success_response(message="Assignment rejected and returned to unassigned queue.")


@authority_portal_bp.patch("/complaints/<complaint_id>/status")
@require_auth
@require_roles("authority")
def staff_update_status(complaint_id: str):
    staff = _get_staff_for_user(g.current_user)
    complaint = Complaint.query.filter_by(id=complaint_id, assigned_staff_id=staff.id).first()
    if not complaint:
        raise AppError("Complaint is not assigned to you.", "FORBIDDEN", 403)

    data = StatusTransitionSchema.model_validate(request.get_json(silent=True) or {})
    updated = transition_complaint_status(
        complaint=complaint,
        actor=g.current_user,
        new_status=data.new_status,
        remarks=data.remarks,
        ip_address=request.remote_addr,
    )
    return success_response(message="Status updated.", data={"complaint": updated.to_dict()})


@authority_portal_bp.post("/complaints/<complaint_id>/comments")
@require_auth
@require_roles("authority")
def staff_add_comment(complaint_id: str):
    staff = _get_staff_for_user(g.current_user)
    complaint = Complaint.query.filter_by(id=complaint_id, assigned_staff_id=staff.id).first()
    if not complaint:
        raise AppError("Complaint is not assigned to you.", "FORBIDDEN", 403)

    data = CommentSchema.model_validate(request.get_json(silent=True) or {})
    created = add_comment(complaint, g.current_user, data.comment, data.visibility)
    return success_response(message="Comment added.", data={"comment": created.to_dict()}, status_code=201)


@authority_portal_bp.post("/complaints/<complaint_id>/resolution")
@require_auth
@require_roles("authority")
def staff_resolve_complaint(complaint_id: str):
    staff = _get_staff_for_user(g.current_user)
    complaint = Complaint.query.filter_by(id=complaint_id, assigned_staff_id=staff.id).first()
    if not complaint:
        raise AppError("Complaint is not assigned to you.", "FORBIDDEN", 403)

    if request.content_type and "multipart/form-data" in request.content_type:
        remarks = (request.form.get("remarks") or "").strip()
        file = request.files.get("file")
        if file:
            raw_bytes = file.read()
            storage_key, detected_mime, file_size = upload_complaint_image(
                complaint.id, raw_bytes, file.mimetype
            )
            db.session.add(
                ComplaintImage(
                    complaint_id=complaint.id,
                    storage_key=storage_key,
                    original_filename=file.filename or "resolution.jpg",
                    mime_type=detected_mime,
                    file_size=file_size,
                    image_type="resolution",
                )
            )
    else:
        body = request.get_json(silent=True) or {}
        remarks = (body.get("remarks") or "").strip()

    if not remarks:
        raise AppError("Resolution remarks are required.", "VALIDATION_ERROR", 422)

    updated = transition_complaint_status(
        complaint=complaint,
        actor=g.current_user,
        new_status="RESOLVED",
        remarks=remarks,
        ip_address=request.remote_addr,
    )
    active_assign = ComplaintAssignment.query.filter(
        ComplaintAssignment.complaint_id == complaint.id,
        ComplaintAssignment.assigned_staff_id == staff.id,
        ComplaintAssignment.assignment_status.in_(["assigned", "accepted"]),
    ).first()
    if active_assign:
        active_assign.assignment_status = "completed"
        active_assign.completed_at = _utcnow()
        complaint.assignment_status = "COMPLETED"
        db.session.commit()

    return success_response(message="Complaint marked as resolved.", data={"complaint": updated.to_dict()})
