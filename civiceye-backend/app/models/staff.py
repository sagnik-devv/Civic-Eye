import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Staff(db.Model):
    __tablename__ = "staff"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    employee_id = db.Column(db.String(60), unique=True, nullable=True)
    designation = db.Column(db.String(150), nullable=False)
    department_id = db.Column(db.String(36), db.ForeignKey("departments.id"), nullable=True, index=True)
    district_id = db.Column(db.String(36), db.ForeignKey("districts.id"), nullable=True, index=True)
    authority_id = db.Column(db.String(36), db.ForeignKey("authorities.id"), nullable=True, index=True)
    jurisdiction = db.Column(db.String(255), nullable=True)
    availability_status = db.Column(db.String(30), nullable=False, default="available", index=True)  # available | busy | unavailable | inactive
    maximum_active_workload = db.Column(db.Integer, nullable=False, default=10)
    is_active = db.Column(db.Boolean, nullable=False, default=True, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", backref=db.backref("staff_profile", uselist=False, cascade="all, delete-orphan"))
    department = db.relationship("Department", foreign_keys=[department_id])
    district = db.relationship("District", foreign_keys=[district_id])
    authority = db.relationship("Authority", foreign_keys=[authority_id])

    def to_dict(self, active_workload: int | None = None):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.user.full_name if self.user else None,
            "email": self.user.email if self.user else None,
            "phone_number": self.user.phone_number if self.user else None,
            "account_status": self.user.account_status if self.user else None,
            "employee_id": self.employee_id,
            "designation": self.designation,
            "department_id": self.department_id,
            "department_name": self.department.department_name if self.department else None,
            "district_id": self.district_id,
            "district_name": self.district.district_name if self.district else None,
            "authority_id": self.authority_id,
            "authority_name": self.authority.authority_name if self.authority else None,
            "jurisdiction": self.jurisdiction,
            "availability_status": self.availability_status,
            "maximum_active_workload": self.maximum_active_workload,
            "active_workload": active_workload,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
