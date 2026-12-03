from .admin import admin_bp
from .admin_auth import admin_auth_bp
from .admin_portal import admin_portal_bp, assignments_bp
from .admin_staff import admin_staff_bp
from .ai import ai_bp
from .analytics import analytics_bp
from .auth import auth_bp
from .authorities import authorities_bp
from .authority_portal import authority_portal_bp
from .complaints import complaints_bp
from .dashboard import dashboard_bp
from .departments import departments_bp
from .districts import districts_bp
from .docs import docs_bp
from .notifications import notifications_bp
from .users import users_bp

ALL_BLUEPRINTS = [
    docs_bp,
    auth_bp,
    admin_auth_bp,
    admin_staff_bp,
    admin_portal_bp,
    assignments_bp,
    authority_portal_bp,
    users_bp,
    districts_bp,
    departments_bp,
    authorities_bp,
    complaints_bp,
    ai_bp,
    dashboard_bp,
    analytics_bp,
    notifications_bp,
    admin_bp,
]
