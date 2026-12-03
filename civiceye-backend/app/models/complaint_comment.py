import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class ComplaintComment(db.Model):
    __tablename__ = "complaint_comments"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    complaint_id = db.Column(db.String(36), db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=False)
    comment = db.Column(db.Text, nullable=False)
    visibility = db.Column(db.String(20), nullable=False, default="public")  # public | internal
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    author = db.relationship("User", foreign_keys=[user_id])

    def to_dict(self):
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "user_id": self.user_id,
            "author_name": self.author.full_name if self.author else None,
            "author_role": self.author.role if self.author else None,
            "comment": self.comment,
            "visibility": self.visibility,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
