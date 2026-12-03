from sqlalchemy import func
from app.extensions import db
from app.models.complaint import Complaint
from app.models.department import Department
from app.models.district import District


def _apply_scope_filters(query, district_id: str | None = None, user=None):
    if user and user.role == "authority" and user.district_id:
        query = query.filter(Complaint.district_id == user.district_id)
    elif district_id:
        query = query.filter(Complaint.district_id == district_id)
    return query


def get_overview_metrics(district_id: str | None = None, user=None) -> dict:
    base = _apply_scope_filters(Complaint.query, district_id, user)

    total = base.count()
    resolved = base.filter(Complaint.status.in_(["RESOLVED", "CLOSED"])).count()
    in_progress = base.filter(Complaint.status.in_(["ASSIGNED", "IN_PROGRESS"])).count()
    pending_verification = base.filter(
        Complaint.status.in_(["SUBMITTED", "AI_ANALYSED", "UNDER_REVIEW"])
    ).count()
    high_priority = base.filter(Complaint.priority.in_(["high", "critical"])).count()

    return {
        "total_complaints": total,
        "open_complaints": max(0, total - resolved),
        "resolved_complaints": resolved,
        "pending_verification": pending_verification,
        "in_progress_complaints": in_progress,
        "high_priority_complaints": high_priority,
    }


def get_category_breakdown(district_id: str | None = None, user=None) -> list[dict]:
    query = db.session.query(Complaint.category, func.count(Complaint.id))
    query = _apply_scope_filters(query, district_id, user)
    rows = query.group_by(Complaint.category).all()
    return [{"category": cat, "count": count} for cat, count in rows]


def get_severity_breakdown(district_id: str | None = None, user=None) -> list[dict]:
    query = db.session.query(Complaint.severity, func.count(Complaint.id))
    query = _apply_scope_filters(query, district_id, user)
    rows = query.group_by(Complaint.severity).all()
    return [{"severity": sev, "count": count} for sev, count in rows]


def get_district_breakdown(user=None) -> list[dict]:
    query = (
        db.session.query(
            District.id,
            District.district_name,
            func.count(Complaint.id),
        )
        .outerjoin(Complaint, Complaint.district_id == District.id)
    )
    if user and user.role == "authority" and user.district_id:
        query = query.filter(District.id == user.district_id)

    rows = query.group_by(District.id, District.district_name).order_by(District.district_name).all()
    return [
        {"district_id": d_id, "district_name": d_name, "count": count}
        for d_id, d_name, count in rows
    ]


def get_department_workload(district_id: str | None = None, user=None) -> list[dict]:
    departments = Department.query.order_by(Department.department_name).all()
    result = []
    for dept in departments:
        q = _apply_scope_filters(
            Complaint.query.filter(Complaint.assigned_department_id == dept.id),
            district_id,
            user,
        )
        total = q.count()
        resolved = q.filter(Complaint.status.in_(["RESOLVED", "CLOSED"])).count()
        result.append(
            {
                "department_id": dept.id,
                "department_name": dept.department_name,
                "assigned_complaints": total,
                "resolved_complaints": resolved,
                "pending_complaints": max(0, total - resolved),
            }
        )
    return result


def get_average_resolution_hours(district_id: str | None = None, user=None) -> dict:
    q = _apply_scope_filters(
        Complaint.query.filter(
            Complaint.submitted_at.isnot(None),
            Complaint.resolved_at.isnot(None),
        ),
        district_id,
        user,
    )
    resolved_rows = q.all()
    if not resolved_rows:
        return {"resolved_count": 0, "average_hours": None}

    total_hours = sum(
        (c.resolved_at - c.submitted_at).total_seconds() / 3600.0
        for c in resolved_rows
        if c.resolved_at and c.submitted_at
    )
    return {
        "resolved_count": len(resolved_rows),
        "average_hours": round(total_hours / len(resolved_rows), 2),
    }


def get_monthly_trends(district_id: str | None = None, user=None) -> list[dict]:
    q = _apply_scope_filters(
        Complaint.query.filter(Complaint.created_at.isnot(None)),
        district_id,
        user,
    )
    buckets: dict[str, dict] = {}
    for c in q.all():
        key = c.created_at.strftime("%Y-%m")
        if key not in buckets:
            buckets[key] = {"period": key, "reported": 0, "resolved": 0}
        buckets[key]["reported"] += 1
        if c.status in ("RESOLVED", "CLOSED"):
            buckets[key]["resolved"] += 1
    return [buckets[k] for k in sorted(buckets.keys())]


def get_heatmap_points(district_id: str | None = None, user=None) -> list[dict]:
    q = _apply_scope_filters(
        Complaint.query.filter(
            Complaint.latitude.isnot(None),
            Complaint.longitude.isnot(None),
        ),
        district_id,
        user,
    )
    return [
        {
            "complaint_id": c.id,
            "complaint_number": c.complaint_number,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "category": c.category,
            "severity": c.severity,
            "status": c.status,
            "district_id": c.district_id,
        }
        for c in q.all()
    ]
