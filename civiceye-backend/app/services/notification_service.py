from app.extensions import db
from app.models.notification import Notification


def create_notification(
    user_id: str,
    title: str,
    message: str,
    notification_type: str = "status_update",
    complaint_id: str | None = None,
) -> Notification:
    notification = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        title=title,
        message=message,
        notification_type=notification_type,
        is_read=False,
    )
    db.session.add(notification)
    return notification
