from flask import Blueprint, g, request
from sqlalchemy import func

from app.middleware.authentication import optional_auth
from app.middleware.error_handler import AppError
from app.models.authority import Authority
from app.models.complaint import Complaint
from app.models.district import District
from app.services.analytics_service import get_overview_metrics
from app.utils.pagination import paginate_query
from app.utils.responses import success_response

districts_bp = Blueprint("districts", __name__, url_prefix="/api/v1/districts")


def _find_punjab_district(identifier: str) -> District | None:
    d = District.query.filter_by(id=identifier, state="Punjab").first()
    if d:
        return d
    normalized = identifier.replace("-", " ").strip().lower()
    return District.query.filter(
        District.state == "Punjab",
        func.lower(District.district_name) == normalized,
    ).first()


@districts_bp.get("")
def list_districts():
    districts = District.query.filter_by(state="Punjab").order_by(District.district_name).all()
    return success_response(
        message="Punjab districts retrieved.",
        data={"districts": [d.to_dict() for d in districts]},
        meta={"total": len(districts)},
    )


@districts_bp.get("/<district_id>")
def get_district(district_id: str):
    district = _find_punjab_district(district_id)
    if not district:
        raise AppError("District not found.", "NOT_FOUND", 404)
    return success_response(message="District retrieved.", data={"district": district.to_dict()})


@districts_bp.get("/<district_id>/complaints")
@optional_auth
def get_district_complaints(district_id: str):
    district = _find_punjab_district(district_id)
    if not district:
        raise AppError("District not found.", "NOT_FOUND", 404)

    user = getattr(g, "current_user", None)
    if not user:
        raise AppError("Authentication required to view complaint records.", "UNAUTHENTICATED", 401)

    query = Complaint.query.filter_by(district_id=district.id).order_by(Complaint.created_at.desc())
    if user.role == "citizen":
        query = query.filter_by(citizen_id=user.id)
    elif user.role == "authority" and user.district_id and user.district_id != district.id:
        raise AppError("Authority cannot view complaints outside its district.", "FORBIDDEN", 403)

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="District complaints retrieved.",
        data={"complaints": [c.to_dict() for c in items]},
        meta=meta,
    )


@districts_bp.get("/<district_id>/authorities")
def get_district_authorities(district_id: str):
    district = _find_punjab_district(district_id)
    if not district:
        raise AppError("District not found.", "NOT_FOUND", 404)

    authorities = Authority.query.filter(
        Authority.is_active.is_(True),
        (Authority.district_id == district.id) | (Authority.district_id.is_(None)),
    ).order_by(Authority.authority_name).all()

    return success_response(
        message="District authorities retrieved.",
        data={"authorities": [a.to_dict() for a in authorities]},
        meta={"total": len(authorities)},
    )


@districts_bp.get("/<district_id>/statistics")
def get_district_statistics(district_id: str):
    district = _find_punjab_district(district_id)
    if not district:
        raise AppError("District not found.", "NOT_FOUND", 404)

    stats = get_overview_metrics(district_id=district.id)
    return success_response(
        message="District statistics retrieved.",
        data={"district": district.to_dict(), "statistics": stats},
    )
