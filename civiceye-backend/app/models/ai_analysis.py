import uuid
from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class AIAnalysis(db.Model):
    __tablename__ = "ai_analyses"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    complaint_id = db.Column(db.String(36), db.ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    model_name = db.Column(db.String(100), nullable=False)
    detected_category = db.Column(db.String(100), nullable=False)
    detected_subcategory = db.Column(db.String(120), nullable=True)
    generated_description = db.Column(db.Text, nullable=True)
    severity = db.Column(db.String(30), nullable=False)
    confidence_score = db.Column(db.Float, nullable=False)
    recommended_department = db.Column(db.String(150), nullable=True)
    recommended_authority_id = db.Column(db.String(36), db.ForeignKey("authorities.id"), nullable=True)
    safety_concern = db.Column(db.Text, nullable=True)
    recommended_action = db.Column(db.Text, nullable=True)
    additional_details = db.Column(db.JSON, nullable=False, default=list)
    detected_objects = db.Column(db.JSON, nullable=False, default=list)
    original_language = db.Column(db.String(20), nullable=False, default="en")
    response_language = db.Column(db.String(20), nullable=False, default="en")
    raw_structured_response = db.Column(db.JSON, nullable=False, default=dict)
    analysis_status = db.Column(db.String(40), nullable=False, default="completed")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = db.relationship("Complaint", backref=db.backref("ai_analyses", lazy="dynamic", cascade="all, delete-orphan"))

    def to_dict(self):
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "model_name": self.model_name,
            "detected_category": self.detected_category,
            "detected_subcategory": self.detected_subcategory,
            "generated_description": self.generated_description,
            "severity": self.severity,
            "confidence_score": self.confidence_score,
            "recommended_department": self.recommended_department,
            "recommended_authority_id": self.recommended_authority_id,
            "safety_concern": self.safety_concern,
            "recommended_action": self.recommended_action,
            "additional_details": self.additional_details or [],
            "detected_objects": self.detected_objects or [],
            "original_language": self.original_language,
            "response_language": self.response_language,
            "analysis_status": self.analysis_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
