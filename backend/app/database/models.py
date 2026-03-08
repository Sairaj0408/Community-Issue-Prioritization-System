from datetime import datetime
from enum import Enum
from typing import Optional, List, Annotated, Any
from pydantic import BaseModel, Field, EmailStr, BeforeValidator
from bson import ObjectId

# Helper to handle MongoDB ObjectId
PyObjectId = Annotated[str, BeforeValidator(str)]

class UserRole(str, Enum):
    CITIZEN = "citizen"
    AUTHORITY = "authority"
    CONTRACTOR = "contractor"

class ComplaintStatus(str, Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    REJECTED = "rejected"

class UserModel(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    email: EmailStr
    hashed_password: str
    full_name: str
    role: UserRole = UserRole.CITIZEN
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }

class ComplaintModel(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    title: str
    description: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    image_url: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[str] = None
    priority_score: Optional[int] = None
    status: ComplaintStatus = ComplaintStatus.PENDING
    citizen_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    # Contractor assignment fields
    assigned_contractor_id: Optional[str] = None
    contractor_progress: Optional[str] = None  # e.g., "not_started", "in_progress", "completed"
    contractor_notes: Optional[str] = None
    admin_approved: bool = False
    completed_at: Optional[datetime] = None

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }
