from datetime import datetime, timezone
from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.department import Department
from app.utils.responses import success_response

departments_bp = Blueprint("departments", __name__, url_prefix="/api/v1/departments")


@departments_bp.get("")
def list_departments():
    depts = Department.query.order_by(Department.department_name).all()
    return success_response(
        message="Departments retrieved.",
        data={"departments": [d.to_dict() for d in depts]},
        meta={"total": len(depts)},
    )


@departments_bp.get("/<department_id>")
def get_department(department_id: str):
    dept = Department.query.filter_by(id=department_id).first()
    if not dept:
        raise AppError("Department not found.", "NOT_FOUND", 404)
    return success_response(message="Department retrieved.", data={"department": dept.to_dict()})


@departments_bp.post("")
@require_auth
@require_roles("administrator", "super_admin")
def create_department():
    body = request.get_json(silent=True) or {}
    name = (body.get("department_name") or "").strip()
    category = (body.get("department_category") or "").strip()
    if not name or not category:
        raise AppError("department_name and department_category are required.", "VALIDATION_ERROR", 422)

    dept = Department(
        department_name=name,
        department_description=body.get("department_description"),
        department_category=category,
        official_website=body.get("official_website"),
        source_url=body.get("source_url"),
        verification_status="verified" if body.get("source_url") else "unverified",
        last_verified_at=datetime.now(timezone.utc) if body.get("source_url") else None,
    )
    db.session.add(dept)
    db.session.commit()
    return success_response(message="Department created.", data={"department": dept.to_dict()}, status_code=201)
