from flask import Blueprint, g

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.error_handler import AppError
from app.models.notification import Notification
from app.utils.responses import success_response

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/v1/notifications")


@notifications_bp.get("")
@require_auth
def list_notifications():
    rows = (
        Notification.query.filter_by(user_id=g.current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    unread_count = Notification.query.filter_by(user_id=g.current_user.id, is_read=False).count()
    return success_response(
        message="Notifications retrieved.",
        data={"notifications": [n.to_dict() for n in rows], "unread_count": unread_count},
    )


@notifications_bp.patch("/<notification_id>/read")
@require_auth
def mark_read(notification_id: str):
    item = Notification.query.filter_by(id=notification_id, user_id=g.current_user.id).first()
    if not item:
        raise AppError("Notification not found.", "NOT_FOUND", 404)
    item.is_read = True
    db.session.commit()
    return success_response(message="Notification marked as read.", data={"notification": item.to_dict()})


@notifications_bp.post("/read-all")
@require_auth
def mark_all_read():
    Notification.query.filter_by(user_id=g.current_user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return success_response(message="All notifications marked as read.")
