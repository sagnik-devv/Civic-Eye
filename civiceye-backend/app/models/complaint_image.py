import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class ComplaintImage(db.Model):
    __tablename__ = "complaint_images"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    complaint_id = db.Column(db.String(36), db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    storage_key = db.Column(db.String(500), nullable=False, unique=True)
    original_filename = db.Column(db.String(255), nullable=False)
    mime_type = db.Column(db.String(80), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    image_type = db.Column(db.String(30), nullable=False, default="evidence")  # evidence | resolution
    uploaded_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = db.relationship("Complaint", backref=db.backref("images", lazy="dynamic", cascade="all, delete-orphan"))

    def to_dict(self, signed_url: str | None = None):
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "storage_key": self.storage_key,
            "original_filename": self.original_filename,
            "mime_type": self.mime_type,
            "file_size": self.file_size,
            "image_type": self.image_type,
            "image_url": signed_url,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
        }
