import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class District(db.Model):
    __tablename__ = "districts"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    district_name = db.Column(db.String(120), unique=True, nullable=False, index=True)
    district_code = db.Column(db.String(40), unique=True, nullable=True)
    state = db.Column(db.String(40), nullable=False, default="Punjab")
    official_source_url = db.Column(db.String(500), nullable=True)
    verification_status = db.Column(db.String(40), nullable=False, default="verified")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "district_name": self.district_name,
            "district_code": self.district_code,
            "state": self.state,
            "official_source_url": self.official_source_url,
            "verification_status": self.verification_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
