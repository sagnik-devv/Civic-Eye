from flask import Blueprint, g, request

from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.services import analytics_service
from app.utils.responses import success_response

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/v1/analytics")


@analytics_bp.get("/complaints")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def complaints_summary():
    district_id = request.args.get("district_id")
    data = analytics_service.get_overview_metrics(district_id=district_id, user=g.current_user)
    return success_response(message="Complaint analytics retrieved.", data=data)


@analytics_bp.get("/categories")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def categories():
    district_id = request.args.get("district_id")
    data = analytics_service.get_category_breakdown(district_id=district_id, user=g.current_user)
    return success_response(message="Category analytics retrieved.", data={"categories": data})


@analytics_bp.get("/severity")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def severity():
    district_id = request.args.get("district_id")
    data = analytics_service.get_severity_breakdown(district_id=district_id, user=g.current_user)
    return success_response(message="Severity analytics retrieved.", data={"severity": data})


@analytics_bp.get("/districts")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def districts():
    data = analytics_service.get_district_breakdown(user=g.current_user)
    return success_response(message="District analytics retrieved.", data={"districts": data})


@analytics_bp.get("/departments")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def departments():
    district_id = request.args.get("district_id")
    data = analytics_service.get_department_workload(district_id=district_id, user=g.current_user)
    return success_response(message="Department analytics retrieved.", data={"departments": data})


@analytics_bp.get("/resolution-time")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def resolution_time():
    district_id = request.args.get("district_id")
    data = analytics_service.get_average_resolution_hours(district_id=district_id, user=g.current_user)
    return success_response(message="Resolution time analytics retrieved.", data=data)


@analytics_bp.get("/trends")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def trends():
    district_id = request.args.get("district_id")
    data = analytics_service.get_monthly_trends(district_id=district_id, user=g.current_user)
    return success_response(message="Trend analytics retrieved.", data={"trends": data})


@analytics_bp.get("/heatmap")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def heatmap():
    district_id = request.args.get("district_id")
    data = analytics_service.get_heatmap_points(district_id=district_id, user=g.current_user)
    return success_response(message="Heatmap points retrieved.", data={"points": data})
