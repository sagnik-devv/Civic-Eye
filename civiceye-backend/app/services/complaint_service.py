from datetime import datetime, timezone
from app.extensions import db
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.authority import Authority
from app.models.complaint import Complaint
from app.models.complaint_assignment import ComplaintAssignment
from app.models.complaint_comment import ComplaintComment
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.user import User
from app.services.assignment_service import auto_assign_complaint
from app.services.geolocation_service import validate_and_get_district
from app.services.notification_service import create_notification
from app.utils.security import generate_complaint_number

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "DRAFT": {"SUBMITTED"},
    "SUBMITTED": {"AI_ANALYSED", "UNDER_REVIEW", "VERIFIED", "REJECTED"},
    "AI_ANALYSED": {"UNDER_REVIEW", "VERIFIED", "REJECTED"},
    "UNDER_REVIEW": {"VERIFIED", "ASSIGNED", "REJECTED"},
    "VERIFIED": {"ASSIGNED", "IN_PROGRESS", "REJECTED"},
    "ASSIGNED": {"IN_PROGRESS", "RESOLVED", "REJECTED"},
    "IN_PROGRESS": {"RESOLVED", "REJECTED"},
    "RESOLVED": {"CLOSED", "REOPENED"},
    "CLOSED": {"REOPENED"},
    "REJECTED": {"REOPENED"},
    "REOPENED": {"UNDER_REVIEW", "VERIFIED", "ASSIGNED", "IN_PROGRESS"},
}


def utcnow():
    return datetime.now(timezone.utc)


def create_complaint(citizen: User, payload: dict) -> Complaint:
    try:
        district = validate_and_get_district(
            payload["district_id"],
            payload.get("latitude"),
            payload.get("longitude"),
        )
    except ValueError as exc:
        raise AppError(str(exc), "VALIDATION_ERROR", 422)

    initial_status = "SUBMITTED" if payload.get("submit_immediately") else "DRAFT"
    now = utcnow()

    complaint = Complaint(
        complaint_number=generate_complaint_number(),
        citizen_id=citizen.id,
        title=payload["title"],
        original_description=payload["original_description"],
        preferred_language=payload.get("preferred_language", "en"),
        category=payload["category"],
        subcategory=payload.get("subcategory"),
        severity=payload.get("severity", "medium"),
        priority=payload.get("priority", "medium"),
        status=initial_status,
        district_id=district.id,
        locality=payload.get("locality"),
        ward_number=payload.get("ward_number"),
        complete_address=payload.get("complete_address"),
        latitude=payload.get("latitude"),
        longitude=payload.get("longitude"),
        submitted_at=now if initial_status == "SUBMITTED" else None,
    )
    db.session.add(complaint)
    db.session.flush()

    db.session.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            previous_status=None,
            new_status=initial_status,
            changed_by=citizen.id,
            remarks="Complaint created." if initial_status == "DRAFT" else "Complaint submitted by citizen.",
        )
    )

    if initial_status == "SUBMITTED":
        auto_assign_complaint(complaint)

        create_notification(
            user_id=citizen.id,
            complaint_id=complaint.id,
            title="Complaint Submitted",
            message=f"Your complaint {complaint.complaint_number} has been submitted.",
            notification_type="complaint_submitted",
        )

    db.session.commit()
    return complaint


def submit_draft_complaint(complaint: Complaint, citizen: User) -> Complaint:
    if complaint.citizen_id != citizen.id:
        raise AppError("You can only submit your own complaint.", "FORBIDDEN", 403)
    if complaint.status != "DRAFT":
        raise AppError("Only DRAFT complaints can be submitted.", "INVALID_TRANSITION", 409)

    now = utcnow()
    complaint.status = "SUBMITTED"
    complaint.submitted_at = now

    auto_assign_complaint(complaint)

    db.session.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            previous_status="DRAFT",
            new_status="SUBMITTED",
            changed_by=citizen.id,
            remarks="Submitted by citizen.",
        )
    )
    create_notification(
        user_id=citizen.id,
        complaint_id=complaint.id,
        title="Complaint Submitted",
        message=f"Complaint {complaint.complaint_number} is now submitted.",
        notification_type="complaint_submitted",
    )
    db.session.commit()
    return complaint


def transition_complaint_status(
    complaint: Complaint,
    actor: User,
    new_status: str,
    remarks: str | None = None,
    authority_id: str | None = None,
    department_id: str | None = None,
    priority: str | None = None,
    ip_address: str | None = None,
) -> Complaint:
    if actor.role == "citizen":
        # Citizens can only reopen resolved/closed complaints
        if new_status != "REOPENED" or complaint.citizen_id != actor.id:
            raise AppError(
                "Citizens cannot modify official complaint status.",
                "FORBIDDEN",
                403,
            )

    if actor.role == "authority":
        if actor.district_id and complaint.district_id != actor.district_id:
            raise AppError(
                "Authority cannot access complaints outside its district jurisdiction.",
                "FORBIDDEN",
                403,
            )

    allowed = ALLOWED_TRANSITIONS.get(complaint.status, set())
    if new_status not in allowed:
        raise AppError(
            f"Transition from {complaint.status} to {new_status} is not permitted.",
            "INVALID_TRANSITION",
            409,
        )

    if new_status == "RESOLVED" and (not remarks or not remarks.strip()):
        raise AppError(
            "Resolution remarks are required when marking a complaint as RESOLVED.",
            "VALIDATION_ERROR",
            422,
        )

    prev_status = complaint.status
    now = utcnow()
    complaint.status = new_status

    if priority:
        complaint.priority = priority
    if department_id:
        complaint.assigned_department_id = department_id
    if new_status == "RESOLVED":
        complaint.resolved_at = now
        complaint.resolution_remarks = remarks
    if new_status == "CLOSED":
        complaint.closed_at = now

    if authority_id:
        auth = Authority.query.filter_by(id=authority_id).first()
        if not auth:
            raise AppError("Assigned authority not found.", "NOT_FOUND", 404)
        # Mark prior active assignments as reassigned
        ComplaintAssignment.query.filter_by(
            complaint_id=complaint.id, assignment_status="active"
        ).update({"assignment_status": "reassigned", "reassigned_at": now})

        complaint.assigned_authority_id = auth.id
        if auth.department_id:
            complaint.assigned_department_id = auth.department_id

        db.session.add(
            ComplaintAssignment(
                complaint_id=complaint.id,
                authority_id=auth.id,
                assigned_by=actor.id,
                assignment_reason=remarks or f"Assigned to {auth.authority_name}",
                assignment_status="active",
            )
        )

    db.session.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            previous_status=prev_status,
            new_status=new_status,
            changed_by=actor.id,
            remarks=remarks,
        )
    )

    db.session.add(
        AuditLog(
            user_id=actor.id,
            action=f"complaint.status.{new_status.lower()}",
            entity_type="complaint",
            entity_id=complaint.id,
            previous_values={"status": prev_status},
            new_values={"status": new_status, "authority_id": authority_id},
            ip_address=ip_address,
        )
    )

    create_notification(
        user_id=complaint.citizen_id,
        complaint_id=complaint.id,
        title=f"Status Updated: {new_status}",
        message=f"Complaint {complaint.complaint_number} changed from {prev_status} to {new_status}.",
        notification_type="status_update",
    )

    db.session.commit()
    return complaint


def add_comment(complaint: Complaint, user: User, comment_text: str, visibility: str) -> ComplaintComment:
    if user.role == "citizen":
        if complaint.citizen_id != user.id:
            raise AppError("You cannot comment on another citizen's complaint.", "FORBIDDEN", 403)
        visibility = "public"

    comment = ComplaintComment(
        complaint_id=complaint.id,
        user_id=user.id,
        comment=comment_text,
        visibility=visibility,
    )
    db.session.add(comment)
    db.session.commit()
    return comment
