from typing import Any, List, Literal
from pydantic import BaseModel, Field, model_validator


class GeminiAnalysisOutput(BaseModel):
    is_civic_issue: bool = Field(default=True)
    category: str = Field(min_length=2, max_length=100)
    subcategory: str = Field(default="", max_length=120)
    description: str = Field(min_length=5)
    severity: Literal["low", "medium", "high", "critical"] = Field(default="medium")
    severity_reason: str = Field(default="")
    safety_concern: str = Field(default="")
    safety_concerns: List[str] = Field(default_factory=list)
    recommended_department: str = Field(default="")
    suggested_department: str = Field(default="")
    recommended_action: str = Field(default="")
    additional_details: List[str] = Field(default_factory=list)
    additional_evidence_required: List[str] = Field(default_factory=list)
    image_quality: Literal["clear", "moderate", "blurry", "unclear", "none"] = Field(default="clear")
    confidence_score: float = Field(default=75.0, ge=0, le=100)
    confidence: float = Field(default=75.0, ge=0, le=100)
    citizen_summary: str = Field(default="")
    detected_objects: List[str] = Field(default_factory=list)
    language_detected: str = Field(default="en")

    @model_validator(mode="before")
    @classmethod
    def normalize_fields(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if isinstance(out.get("severity"), str):
            out["severity"] = out["severity"].strip().lower()
        if isinstance(out.get("image_quality"), str):
            iq = out["image_quality"].strip().lower()
            out["image_quality"] = iq if iq in {"clear", "moderate", "blurry", "unclear", "none"} else "moderate"

        # Sync confidence / confidence_score
        if "confidence" in out and "confidence_score" not in out:
            out["confidence_score"] = out["confidence"]
        elif "confidence_score" in out and "confidence" not in out:
            out["confidence"] = out["confidence_score"]

        # Sync suggested_department / recommended_department
        if out.get("suggested_department") and not out.get("recommended_department"):
            out["recommended_department"] = out["suggested_department"]
        elif out.get("recommended_department") and not out.get("suggested_department"):
            out["suggested_department"] = out["recommended_department"]

        # Sync safety_concerns / safety_concern
        if out.get("safety_concerns") and not out.get("safety_concern"):
            out["safety_concern"] = "; ".join(str(s) for s in out["safety_concerns"] if s)
        elif out.get("safety_concern") and not out.get("safety_concerns"):
            out["safety_concerns"] = [out["safety_concern"]]

        # Sync additional_evidence_required / additional_details
        if out.get("additional_evidence_required") and not out.get("additional_details"):
            out["additional_details"] = out["additional_evidence_required"]
        elif out.get("additional_details") and not out.get("additional_evidence_required"):
            out["additional_evidence_required"] = out["additional_details"]

        if not out.get("citizen_summary") and out.get("description"):
            out["citizen_summary"] = str(out["description"])[:240]
        return out


class GeminiAssistantOutput(BaseModel):
    reply: str = Field(min_length=1)
    referenced_complaint_ids: List[str] = Field(default_factory=list)
    suggested_next_steps: List[str] = Field(default_factory=list)
    escalation_guidance: str = Field(default="")


class GeminiOperationalSummaryOutput(BaseModel):
    executive_summary: str = Field(min_length=10)
    top_hotspots: List[str] = Field(default_factory=list)
    urgent_risks: List[str] = Field(default_factory=list)
    department_bottlenecks: List[str] = Field(default_factory=list)
    recommended_actions: List[str] = Field(default_factory=list)


class GeminiPeriodReportOutput(BaseModel):
    title: str = Field(min_length=5)
    executive_summary: str = Field(min_length=10)
    key_findings: List[str] = Field(default_factory=list)
    district_highlights: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)


class GeminiDuplicateAssessmentOutput(BaseModel):
    is_likely_duplicate: bool = Field(default=False)
    similarity_score: float = Field(default=0.0, ge=0, le=100)
    reason: str = Field(default="")


class GeminiVoiceTranscriptOutput(BaseModel):
    transcript: str = Field(default="")
    language_detected: str = Field(default="en")
