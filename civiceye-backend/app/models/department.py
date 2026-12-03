import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Department(db.Model):
    __tablename__ = "departments"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    department_name = db.Column(db.String(200), unique=True, nullable=False, index=True)
    department_description = db.Column(db.Text, nullable=True)
    department_category = db.Column(db.String(100), nullable=False, index=True)
    official_website = db.Column(db.String(500), nullable=True)
    verification_status = db.Column(db.String(40), nullable=False, default="unverified")
    source_url = db.Column(db.String(500), nullable=True)
    last_verified_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "department_name": self.department_name,
            "department_description": self.department_description,
            "department_category": self.department_category,
            "official_website": self.official_website,
            "verification_status": self.verification_status,
            "source_url": self.source_url,
            "last_verified_at": self.last_verified_at.isoformat() if self.last_verified_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
