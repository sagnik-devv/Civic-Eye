from typing import Literal, Optional
from pydantic import BaseModel, Field


class CreateComplaintSchema(BaseModel):
    title: str = Field(min_length=5, max_length=255)
    original_description: str = Field(min_length=10)
    preferred_language: Literal["en", "pa", "hi"] = "en"
    category: str = Field(min_length=2, max_length=100)
    subcategory: Optional[str] = Field(default=None, max_length=120)
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    district_id: str = Field(min_length=1)
    locality: Optional[str] = Field(default=None, max_length=150)
    ward_number: Optional[str] = Field(default=None, max_length=60)
    complete_address: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    submit_immediately: bool = False


class UpdateComplaintSchema(BaseModel):
    title: Optional[str] = Field(default=None, min_length=5, max_length=255)
    original_description: Optional[str] = Field(default=None, min_length=10)
    category: Optional[str] = Field(default=None, min_length=2, max_length=100)
    subcategory: Optional[str] = Field(default=None, max_length=120)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    locality: Optional[str] = Field(default=None, max_length=150)
    ward_number: Optional[str] = Field(default=None, max_length=60)
    complete_address: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)


class StatusTransitionSchema(BaseModel):
    new_status: Literal[
        "SUBMITTED",
        "AI_ANALYSED",
        "UNDER_REVIEW",
        "VERIFIED",
        "ASSIGNED",
        "IN_PROGRESS",
        "RESOLVED",
        "CLOSED",
        "REJECTED",
        "REOPENED",
    ]
    remarks: Optional[str] = None
    authority_id: Optional[str] = None
    department_id: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None


class CommentSchema(BaseModel):
    comment: str = Field(min_length=1, max_length=2000)
    visibility: Literal["public", "internal"] = "public"
