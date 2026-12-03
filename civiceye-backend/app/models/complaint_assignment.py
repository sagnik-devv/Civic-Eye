import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class ComplaintAssignment(db.Model):
    __tablename__ = "complaint_assignments"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    complaint_id = db.Column(db.String(36), db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_staff_id = db.Column(db.String(36), db.ForeignKey("staff.id"), nullable=True, index=True)
    authority_id = db.Column(db.String(36), db.ForeignKey("authorities.id"), nullable=True, index=True)
    department_id = db.Column(db.String(36), db.ForeignKey("departments.id"), nullable=True, index=True)
    assigned_by = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=True)
    assignment_type = db.Column(db.String(30), nullable=False, default="automatic")  # automatic | manual
    assignment_reason = db.Column(db.Text, nullable=True)
    assignment_status = db.Column(db.String(40), nullable=False, default="assigned")  # assigned | accepted | rejected | reassigned | completed | cancelled
    assigned_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    accepted_at = db.Column(db.DateTime(timezone=True), nullable=True)
    completed_at = db.Column(db.DateTime(timezone=True), nullable=True)
    reassigned_at = db.Column(db.DateTime(timezone=True), nullable=True)
    reassigned_from_id = db.Column(db.String(36), db.ForeignKey("complaint_assignments.id"), nullable=True)

    staff = db.relationship("Staff", foreign_keys=[assigned_staff_id])
    authority = db.relationship("Authority", foreign_keys=[authority_id])
    department = db.relationship("Department", foreign_keys=[department_id])
    assigner = db.relationship("User", foreign_keys=[assigned_by])

    def to_dict(self):
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "assigned_staff_id": self.assigned_staff_id,
            "staff_name": self.staff.user.full_name if self.staff and self.staff.user else None,
            "staff_designation": self.staff.designation if self.staff else None,
            "authority_id": self.authority_id,
            "authority_name": self.authority.authority_name if self.authority else None,
            "department_id": self.department_id,
            "department_name": self.department.department_name if self.department else None,
            "assigned_by": self.assigned_by,
            "assigned_by_name": self.assigner.full_name if self.assigner else "System Assignment Engine",
            "assignment_type": self.assignment_type,
            "assignment_reason": self.assignment_reason,
            "assignment_status": self.assignment_status,
            "assigned_at": self.assigned_at.isoformat() if self.assigned_at else None,
            "accepted_at": self.accepted_at.isoformat() if self.accepted_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "reassigned_at": self.reassigned_at.isoformat() if self.reassigned_at else None,
            "reassigned_from_id": self.reassigned_from_id,
        }
