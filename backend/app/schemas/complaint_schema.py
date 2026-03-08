from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database.models import ComplaintStatus

class ComplaintBase(BaseModel):
    title: str
    description: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    image_url: Optional[str] = None

class ComplaintCreate(BaseModel):
    title: str
    description: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    image_file_base64: Optional[str] = None

class ComplaintResponse(ComplaintBase):
    id: str
    category: Optional[str] = None
    severity: Optional[str] = None
    priority_score: Optional[int] = None
    status: ComplaintStatus
    citizen_id: str
    created_at: datetime
    # Contractor fields
    assigned_contractor_id: Optional[str] = None
    contractor_progress: Optional[str] = None
    contractor_notes: Optional[str] = None
    admin_approved: bool = False
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True
