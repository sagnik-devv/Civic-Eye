from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterSchema(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone_number: Optional[str] = Field(default=None, max_length=30)
    password: str = Field(min_length=8, max_length=128)
    preferred_language: Literal["en", "pa", "hi"] = "en"
    district_id: Optional[str] = None


class LoginSchema(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshSchema(BaseModel):
    refresh_token: str = Field(min_length=10)


class ForgotPasswordSchema(BaseModel):
    email: EmailStr


class ResetPasswordSchema(BaseModel):
    token: str = Field(min_length=10)
    new_password: str = Field(min_length=8, max_length=128)


class VerifyEmailSchema(BaseModel):
    token: str = Field(min_length=10)
