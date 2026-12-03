import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    full_name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    phone_number = db.Column(db.String(30), nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default="citizen", index=True)
    preferred_language = db.Column(db.String(10), nullable=False, default="en")
    district_id = db.Column(db.String(36), db.ForeignKey("districts.id"), nullable=True, index=True)
    authority_id = db.Column(db.String(36), db.ForeignKey("authorities.id"), nullable=True)
    account_status = db.Column(db.String(30), nullable=False, default="active")
    employee_id = db.Column(db.String(60), nullable=True)
    designation = db.Column(db.String(150), nullable=True)
    department_id = db.Column(db.String(36), db.ForeignKey("departments.id"), nullable=True)
    profile_photo_url = db.Column(db.String(500), nullable=True)
    email_verified = db.Column(db.Boolean, nullable=False, default=False)
    phone_verified = db.Column(db.Boolean, nullable=False, default=False)
    email_verification_token_hash = db.Column(db.String(128), nullable=True)
    password_reset_token_hash = db.Column(db.String(128), nullable=True)
    password_reset_expires_at = db.Column(db.DateTime(timezone=True), nullable=True)
    failed_login_attempts = db.Column(db.Integer, nullable=False, default=0)
    locked_until = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    last_login_at = db.Column(db.DateTime(timezone=True), nullable=True)

    district = db.relationship("District", foreign_keys=[district_id])
    department = db.relationship("Department", foreign_keys=[department_id])

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "phone_number": self.phone_number,
            "role": self.role,
            "preferred_language": self.preferred_language,
            "district_id": self.district_id,
            "district_name": self.district.district_name if self.district else None,
            "authority_id": self.authority_id,
            "department_id": self.department_id,
            "department_name": self.department.department_name if self.department else None,
            "employee_id": self.employee_id,
            "designation": self.designation,
            "profile_photo_url": self.profile_photo_url,
            "account_status": self.account_status,
            "email_verified": self.email_verified,
            "phone_verified": self.phone_verified,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "last_login_at": self.last_login_at.isoformat() if self.last_login_at else None,
        }
