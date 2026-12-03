import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Complaint(db.Model):
    __tablename__ = "complaints"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    complaint_number = db.Column(db.String(40), unique=True, nullable=False, index=True)
    citizen_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=False, index=True)
    title = db.Column(db.String(255), nullable=False)
    original_description = db.Column(db.Text, nullable=False)
    translated_description = db.Column(db.Text, nullable=True)
    preferred_language = db.Column(db.String(10), nullable=False, default="en")
    category = db.Column(db.String(100), nullable=False, index=True)
    subcategory = db.Column(db.String(120), nullable=True)
    severity = db.Column(db.String(30), nullable=False, default="medium", index=True)
    priority = db.Column(db.String(30), nullable=False, default="medium", index=True)
    status = db.Column(db.String(40), nullable=False, default="DRAFT", index=True)
    district_id = db.Column(db.String(36), db.ForeignKey("districts.id"), nullable=False, index=True)
    locality = db.Column(db.String(150), nullable=True)
    ward_number = db.Column(db.String(60), nullable=True)
    complete_address = db.Column(db.Text, nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    ai_analysis_id = db.Column(db.String(36), nullable=True)
    assigned_authority_id = db.Column(db.String(36), db.ForeignKey("authorities.id"), nullable=True, index=True)
    assigned_department_id = db.Column(db.String(36), db.ForeignKey("departments.id"), nullable=True, index=True)
    assigned_staff_id = db.Column(db.String(36), db.ForeignKey("staff.id"), nullable=True, index=True)
    assignment_status = db.Column(db.String(40), nullable=False, default="UNASSIGNED", index=True)
    assignment_created_at = db.Column(db.DateTime(timezone=True), nullable=True)
    resolution_remarks = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    submitted_at = db.Column(db.DateTime(timezone=True), nullable=True)
    resolved_at = db.Column(db.DateTime(timezone=True), nullable=True)
    closed_at = db.Column(db.DateTime(timezone=True), nullable=True)

    citizen = db.relationship("User", foreign_keys=[citizen_id])
    district = db.relationship("District", foreign_keys=[district_id])
    assigned_authority = db.relationship("Authority", foreign_keys=[assigned_authority_id])
    assigned_department = db.relationship("Department", foreign_keys=[assigned_department_id])
    assigned_staff = db.relationship("Staff", foreign_keys=[assigned_staff_id])

    def to_dict(self):
        from app.models.ai_analysis import AIAnalysis

        analysis_obj = (
            db.session.get(AIAnalysis, self.ai_analysis_id)
            if self.ai_analysis_id
            else None
        )
        return {
            "id": self.id,
            "complaint_number": self.complaint_number,
            "citizen_id": self.citizen_id,
            "citizen_name": self.citizen.full_name if self.citizen else None,
            "title": self.title,
            "original_description": self.original_description,
            "translated_description": self.translated_description,
            "preferred_language": self.preferred_language,
            "category": self.category,
            "subcategory": self.subcategory,
            "severity": self.severity,
            "priority": self.priority,
            "status": self.status,
            "district_id": self.district_id,
            "district_name": self.district.district_name if self.district else None,
            "locality": self.locality,
            "ward_number": self.ward_number,
            "complete_address": self.complete_address,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "ai_analysis_id": self.ai_analysis_id,
            "ai_analysis": analysis_obj.to_dict() if analysis_obj else None,
            "assigned_authority_id": self.assigned_authority_id,
            "assigned_authority_name": self.assigned_authority.authority_name if self.assigned_authority else None,
            "assigned_department_id": self.assigned_department_id,
            "assigned_department_name": self.assigned_department.department_name if self.assigned_department else None,
            "assigned_staff_id": self.assigned_staff_id,
            "assigned_staff_name": self.assigned_staff.user.full_name if self.assigned_staff and self.assigned_staff.user else None,
            "assigned_staff_designation": self.assigned_staff.designation if self.assigned_staff else None,
            "assignment_status": self.assignment_status,
            "assignment_created_at": self.assignment_created_at.isoformat() if self.assignment_created_at else None,
            "resolution_remarks": self.resolution_remarks,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "resolved_at": self.resolved_at.isoformat() if self.resolved_at else None,
            "closed_at": self.closed_at.isoformat() if self.closed_at else None,
        }
