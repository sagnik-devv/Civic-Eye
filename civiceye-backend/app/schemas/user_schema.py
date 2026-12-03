from typing import Literal, Optional
from pydantic import BaseModel, Field


class UpdateProfileSchema(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone_number: Optional[str] = Field(default=None, max_length=30)
    preferred_language: Optional[Literal["en", "pa", "hi"]] = None
    district_id: Optional[str] = None


class AdminUpdateUserSchema(BaseModel):
    role: Optional[Literal["citizen", "authority", "administrator"]] = None
    account_status: Optional[Literal["active", "suspended", "deactivated"]] = None
    district_id: Optional[str] = None
    authority_id: Optional[str] = None
