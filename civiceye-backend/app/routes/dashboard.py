from flask import Blueprint, g, request

from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.services.analytics_service import get_overview_metrics
from app.utils.responses import success_response

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/v1/dashboard")


@dashboard_bp.get("/overview")
@require_auth
@require_roles("authority", "administrator", "super_admin")
def overview():
    district_id = request.args.get("district_id")
    metrics = get_overview_metrics(district_id=district_id, user=g.current_user)
    return success_response(
        message="Dashboard overview retrieved.",
        data={"overview": metrics},
    )
