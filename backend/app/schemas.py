from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import TaskStatus


# --- Auth ---
class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    team_id: Optional[int]

    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    token: str
    user: UserOut


# --- Team ---
class TeamCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=30)


class TeamJoinRequest(BaseModel):
    invite_code: str


class TeamOut(BaseModel):
    id: int
    name: str
    invite_code: str
    owner_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TeamJoinResponse(BaseModel):
    team: dict
    redirect: str


class MemberOut(BaseModel):
    id: int
    email: str
    role: str
    created_at: datetime


# --- Tasks ---
class TaskCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    assignee_id: Optional[int] = None


class TaskUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=100)
    assignee_id: Optional[int] = None


class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatus


class TaskOut(BaseModel):
    id: int
    team_id: int
    title: str
    status: TaskStatus
    creator_id: int
    assignee_id: Optional[int]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Messages ---
class MessageCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=1000)


class MessageOut(BaseModel):
    id: int
    user_id: int
    user_email: str
    content: str
    created_at: datetime
