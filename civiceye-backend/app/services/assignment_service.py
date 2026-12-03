from datetime import datetime, timezone
from app.extensions import db
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.authority import Authority
from app.models.complaint import Complaint
from app.models.complaint_assignment import ComplaintAssignment
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.staff import Staff
from app.models.user import User
from app.services.authority_routing_service import recommend_verified_authority
from app.services.notification_service import create_notification


def utcnow():
    return datetime.now(timezone.utc)


def get_staff_active_workload(staff_id: str) -> int:
    return Complaint.query.filter(
        Complaint.assigned_staff_id == staff_id,
        ~Complaint.status.in_(["RESOLVED", "CLOSED", "REJECTED"]),
    ).count()


def auto_assign_complaint(complaint: Complaint) -> dict:
    """
    Automatic workload-based assignment engine.
    1. Resolves verified authority & department for category + district.
    2. Finds active, available registered staff in that jurisdiction & department.
    3. Selects staff with lowest active workload below maximum_active_workload.
    4. If none found, marks complaint UNASSIGNED and notifies administrators.
    """
    routing = recommend_verified_authority(
        complaint.category, complaint.district_id, complaint.locality
    )
    matched_authority = routing.get("authority") if routing.get("authority_found") else None
    matched_authority_id = matched_authority["id"] if matched_authority else None
    matched_department_id = (
        matched_authority.get("department_id") if matched_authority else None
    )

    if matched_authority_id:
        complaint.assigned_authority_id = matched_authority_id
    if matched_department_id:
        complaint.assigned_department_id = matched_department_id

    # Query eligible staff
    staff_query = (
        Staff.query.join(User, Staff.user_id == User.id)
        .filter(
            Staff.is_active.is_(True),
            Staff.availability_status == "available",
            User.account_status == "active",
            (Staff.district_id == complaint.district_id) | (Staff.district_id.is_(None)),
        )
    )
    if matched_department_id:
        staff_query = staff_query.filter(
            (Staff.department_id == matched_department_id) | (Staff.department_id.is_(None))
        )

    candidates = staff_query.order_by(Staff.created_at.asc()).all()

    eligible: list[tuple[int, Staff]] = []
    for member in candidates:
        workload = get_staff_active_workload(member.id)
        if workload < member.maximum_active_workload:
            eligible.append((workload, member))

    if not eligible:
        complaint.assignment_status = "UNASSIGNED"
        complaint.assigned_staff_id = None
        reason = (
            "No eligible active and available staff found for this Punjab district and department."
        )
        admins = User.query.filter(
            User.role.in_(["administrator", "super_admin"]),
            User.account_status == "active",
        ).all()
        for admin in admins:
            create_notification(
                user_id=admin.id,
                complaint_id=complaint.id,
                title="Unassigned Complaint",
                message=f"Complaint {complaint.complaint_number} requires manual assignment: {reason}",
                notification_type="unassigned_complaint",
            )
        return {
            "assigned": False,
            "reason": reason,
            "routing": routing,
        }

    # Lowest workload first, oldest staff created_at tie-breaker
    eligible.sort(key=lambda item: (item[0], item[1].created_at))
    chosen_workload, chosen_staff = eligible[0]

    now = utcnow()
    reason = (
        f"Automatically assigned to {chosen_staff.user.full_name} ({chosen_staff.designation}) "
        f"based on jurisdiction match and lowest active workload ({chosen_workload})."
    )

    assignment = ComplaintAssignment(
        complaint_id=complaint.id,
        assigned_staff_id=chosen_staff.id,
        authority_id=matched_authority_id or chosen_staff.authority_id,
        department_id=matched_department_id or chosen_staff.department_id,
        assigned_by=None,
        assignment_type="automatic",
        assignment_reason=reason,
        assignment_status="assigned",
        assigned_at=now,
    )
    db.session.add(assignment)

    complaint.assigned_staff_id = chosen_staff.id
    if not complaint.assigned_authority_id and chosen_staff.authority_id:
        complaint.assigned_authority_id = chosen_staff.authority_id
    if not complaint.assigned_department_id and chosen_staff.department_id:
        complaint.assigned_department_id = chosen_staff.department_id
    complaint.assignment_status = "ASSIGNED"
    complaint.assignment_created_at = now

    create_notification(
        user_id=chosen_staff.user_id,
        complaint_id=complaint.id,
        title="New Complaint Assigned",
        message=f"Complaint {complaint.complaint_number} ({complaint.category}) has been assigned to you.",
        notification_type="complaint_assigned",
    )
    create_notification(
        user_id=complaint.citizen_id,
        complaint_id=complaint.id,
        title="Officer Assigned",
        message=f"Your complaint {complaint.complaint_number} has been assigned to {chosen_staff.user.full_name} ({chosen_staff.designation}).",
        notification_type="complaint_assigned",
    )

    return {
        "assigned": True,
        "staff": chosen_staff.to_dict(active_workload=chosen_workload + 1),
        "reason": reason,
        "routing": routing,
    }


def manual_assign_complaint(
    complaint: Complaint,
    actor: User,
    staff_id: str,
    reason: str,
    authority_id: str | None = None,
    department_id: str | None = None,
    ip_address: str | None = None,
) -> ComplaintAssignment:
    staff = Staff.query.filter_by(id=staff_id).first()
    if not staff or not staff.is_active or not staff.user or staff.user.account_status != "active":
        raise AppError("Selected staff member is inactive or does not exist.", "VALIDATION_ERROR", 422)

    if authority_id:
        auth = Authority.query.filter_by(id=authority_id).first()
        if not auth:
            raise AppError("Selected authority not found.", "NOT_FOUND", 404)

    now = utcnow()
    prev_active = ComplaintAssignment.query.filter(
        ComplaintAssignment.complaint_id == complaint.id,
        ComplaintAssignment.assignment_status.in_(["assigned", "accepted"]),
    ).first()

    prev_staff_user_id = prev_active.staff.user_id if prev_active and prev_active.staff else None

    if prev_active:
        prev_active.assignment_status = "reassigned"
        prev_active.reassigned_at = now

    new_assignment = ComplaintAssignment(
        complaint_id=complaint.id,
        assigned_staff_id=staff.id,
        authority_id=authority_id or staff.authority_id or complaint.assigned_authority_id,
        department_id=department_id or staff.department_id or complaint.assigned_department_id,
        assigned_by=actor.id,
        assignment_type="manual",
        assignment_reason=reason,
        assignment_status="assigned",
        assigned_at=now,
        reassigned_from_id=prev_active.id if prev_active else None,
    )
    db.session.add(new_assignment)

    complaint.assigned_staff_id = staff.id
    complaint.assigned_authority_id = new_assignment.authority_id
    complaint.assigned_department_id = new_assignment.department_id
    complaint.assignment_status = "ASSIGNED"
    complaint.assignment_created_at = now

    if complaint.status in ("SUBMITTED", "AI_ANALYSED", "UNDER_REVIEW", "VERIFIED", "REOPENED"):
        prev_status = complaint.status
        complaint.status = "ASSIGNED"
        db.session.add(
            ComplaintStatusHistory(
                complaint_id=complaint.id,
                previous_status=prev_status,
                new_status="ASSIGNED",
                changed_by=actor.id,
                remarks=reason,
            )
        )

    db.session.add(
        AuditLog(
            user_id=actor.id,
            action="complaint.reassign" if prev_active else "complaint.assign",
            entity_type="complaint",
            entity_id=complaint.id,
            previous_values={"assigned_staff_id": prev_active.assigned_staff_id if prev_active else None},
            new_values={"assigned_staff_id": staff.id, "reason": reason},
            ip_address=ip_address,
        )
    )

    if prev_staff_user_id and prev_staff_user_id != staff.user_id:
        create_notification(
            user_id=prev_staff_user_id,
            complaint_id=complaint.id,
            title="Complaint Reassigned",
            message=f"Complaint {complaint.complaint_number} has been reassigned to another officer.",
            notification_type="complaint_reassigned",
        )

    create_notification(
        user_id=staff.user_id,
        complaint_id=complaint.id,
        title="Complaint Assigned to You",
        message=f"Complaint {complaint.complaint_number} ({complaint.category}) assigned by {actor.full_name}.",
        notification_type="complaint_assigned",
    )
    create_notification(
        user_id=complaint.citizen_id,
        complaint_id=complaint.id,
        title="Assigned Officer Updated" if prev_active else "Officer Assigned",
        message=f"Complaint {complaint.complaint_number} is now assigned to {staff.user.full_name} ({staff.designation}).",
        notification_type="complaint_assigned",
    )

    db.session.commit()
    return new_assignment


def recommend_staff_for_complaint(complaint: Complaint) -> dict:
    """Recommends eligible registered staff for a complaint without mutating DB state."""
    routing = recommend_verified_authority(
        complaint.category, complaint.district_id, complaint.locality
    )
    matched_authority = routing.get("authority") if routing.get("authority_found") else None
    matched_department_id = (
        matched_authority.get("department_id") if matched_authority else None
    )

    staff_query = (
        Staff.query.join(User, Staff.user_id == User.id)
        .filter(
            Staff.is_active.is_(True),
            Staff.availability_status == "available",
            User.account_status == "active",
            (Staff.district_id == complaint.district_id) | (Staff.district_id.is_(None)),
        )
    )
    if matched_department_id:
        staff_query = staff_query.filter(
            (Staff.department_id == matched_department_id) | (Staff.department_id.is_(None))
        )

    candidates = staff_query.order_by(Staff.created_at.asc()).all()
    recommendations = []
    for member in candidates:
        workload = get_staff_active_workload(member.id)
        if workload < member.maximum_active_workload:
            recommendations.append(
                {
                    "staff_id": member.id,
                    "full_name": member.user.full_name if member.user else None,
                    "designation": member.designation,
                    "department_id": member.department_id,
                    "district_id": member.district_id,
                    "active_workload": workload,
                    "maximum_active_workload": member.maximum_active_workload,
                }
            )

    recommendations.sort(key=lambda r: r["active_workload"])
    return {
        "complaint_id": complaint.id,
        "routing": routing,
        "recommended_staff": recommendations[:5],
    }
