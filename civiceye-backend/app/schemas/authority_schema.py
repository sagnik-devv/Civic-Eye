from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class CreateAuthoritySchema(BaseModel):
    authority_name: str = Field(min_length=2, max_length=255)
    authority_type: str = Field(min_length=2, max_length=80)
    department_id: Optional[str] = None
    district_id: Optional[str] = None
    jurisdiction_description: Optional[str] = None
    handled_categories: List[str] = Field(default_factory=list)
    address: Optional[str] = None
    official_phone: Optional[str] = Field(default=None, max_length=60)
    official_mobile: Optional[str] = Field(default=None, max_length=60)
    official_email: Optional[str] = Field(default=None, max_length=255)
    official_website: Optional[str] = Field(default=None, max_length=500)
    official_complaint_portal: Optional[str] = Field(default=None, max_length=500)
    working_hours: Optional[str] = Field(default=None, max_length=150)
    officer_name: Optional[str] = Field(default=None, max_length=150)
    officer_designation: Optional[str] = Field(default=None, max_length=150)
    escalation_authority_id: Optional[str] = None
    source_url: Optional[str] = Field(default=None, max_length=500)
    source_note: Optional[str] = None
    source_verification_label: Optional[str] = Field(default=None, max_length=120)


class UpdateAuthoritySchema(BaseModel):
    authority_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    authority_type: Optional[str] = Field(default=None, min_length=2, max_length=80)
    department_id: Optional[str] = None
    district_id: Optional[str] = None
    jurisdiction_description: Optional[str] = None
    handled_categories: Optional[List[str]] = None
    address: Optional[str] = None
    official_phone: Optional[str] = Field(default=None, max_length=60)
    official_mobile: Optional[str] = Field(default=None, max_length=60)
    official_email: Optional[str] = Field(default=None, max_length=255)
    official_website: Optional[str] = Field(default=None, max_length=500)
    official_complaint_portal: Optional[str] = Field(default=None, max_length=500)
    working_hours: Optional[str] = Field(default=None, max_length=150)
    officer_name: Optional[str] = Field(default=None, max_length=150)
    officer_designation: Optional[str] = Field(default=None, max_length=150)
    escalation_authority_id: Optional[str] = None
    source_url: Optional[str] = Field(default=None, max_length=500)
    source_note: Optional[str] = None
    source_verification_label: Optional[str] = Field(default=None, max_length=120)
    verification_status: Optional[Literal["verified", "unverified", "rejected"]] = None
    is_active: Optional[bool] = None
