import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Authority(db.Model):
    __tablename__ = "authorities"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    authority_name = db.Column(db.String(255), nullable=False, index=True)
    authority_type = db.Column(db.String(80), nullable=False, index=True)  # State, District, Urban Local Body, Rural, Specialised
    department_id = db.Column(db.String(36), db.ForeignKey("departments.id"), nullable=True, index=True)
    district_id = db.Column(db.String(36), db.ForeignKey("districts.id"), nullable=True, index=True)
    jurisdiction_description = db.Column(db.Text, nullable=True)
    handled_categories = db.Column(db.JSON, nullable=False, default=list)
    address = db.Column(db.Text, nullable=True)
    official_phone = db.Column(db.String(60), nullable=True)
    official_mobile = db.Column(db.String(60), nullable=True)
    official_email = db.Column(db.String(255), nullable=True)
    official_website = db.Column(db.String(500), nullable=True)
    official_complaint_portal = db.Column(db.String(500), nullable=True)
    working_hours = db.Column(db.String(150), nullable=True)
    officer_name = db.Column(db.String(150), nullable=True)
    officer_designation = db.Column(db.String(150), nullable=True)
    escalation_authority_id = db.Column(db.String(36), db.ForeignKey("authorities.id"), nullable=True)
    source_url = db.Column(db.String(500), nullable=True)
    source_note = db.Column(db.Text, nullable=True)
    source_verification_label = db.Column(db.String(120), nullable=True)
    verification_status = db.Column(db.String(40), nullable=False, default="unverified", index=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True, index=True)
    last_verified_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    department = db.relationship("Department", foreign_keys=[department_id])
    district = db.relationship("District", foreign_keys=[district_id])

    def to_dict(self):
        return {
            "id": self.id,
            "authority_name": self.authority_name,
            "authority_type": self.authority_type,
            "department_id": self.department_id,
            "department_name": self.department.department_name if self.department else None,
            "district_id": self.district_id,
            "district_name": self.district.district_name if self.district else None,
            "jurisdiction_description": self.jurisdiction_description,
            "handled_categories": self.handled_categories or [],
            "address": self.address,
            "official_phone": self.official_phone,
            "official_mobile": self.official_mobile,
            "official_email": self.official_email,
            "official_website": self.official_website,
            "official_complaint_portal": self.official_complaint_portal,
            "working_hours": self.working_hours,
            "officer_name": self.officer_name,
            "officer_designation": self.officer_designation,
            "escalation_authority_id": self.escalation_authority_id,
            "source_url": self.source_url,
            "source_note": self.source_note,
            "source_verification_label": self.source_verification_label,
            "verification_status": self.verification_status,
            "is_active": self.is_active,
            "last_verified_at": self.last_verified_at.isoformat() if self.last_verified_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
