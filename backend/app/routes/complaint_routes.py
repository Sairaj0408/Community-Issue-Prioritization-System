from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from typing import List, Optional
from app.database.connection import get_database
from app.database.models import ComplaintModel, UserModel, UserRole
from app.schemas.complaint_schema import ComplaintResponse
from app.services.complaint_service import get_ai_analysis
from app.utils.security import JWTError, jwt
from app.config.settings import settings
from fastapi.security import OAuth2PasswordBearer
from datetime import datetime
from bson import ObjectId

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

router = APIRouter(prefix="/complaints", tags=["complaints"])

async def get_current_user(token: str = Depends(oauth2_scheme)):
    db = get_database()
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"email": email})
    if user is None:
        raise credentials_exception
    return UserModel(**user)

@router.post("/", response_model=ComplaintResponse)
async def create_complaint(
    title: str = Form(...),
    description: str = Form(...),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    file: Optional[UploadFile] = File(None),
    current_user: UserModel = Depends(get_current_user)
):
    db = get_database()
    
    image_bytes = None
    if file:
        image_bytes = await file.read()
    
    # Call AI Service for analysis (Groq)
    ai_results = await get_ai_analysis(description, image_bytes)
    
    complaint_dict = {
        "title": title,
        "description": description,
        "latitude": latitude,
        "longitude": longitude,
        "category": ai_results["category"],
        "severity": ai_results["severity"],
        "priority_score": ai_results["priority_score"],
        "status": "pending",
        "citizen_id": str(current_user.id),
        "created_at": datetime.utcnow()
    }
    
    result = await db.complaints.insert_one(complaint_dict)
    
    # Return properly formatted response matching schema
    return {
        "id": str(result.inserted_id),
        "title": title,
        "description": description,
        "latitude": latitude,
        "longitude": longitude,
        "image_url": None,
        "category": ai_results["category"],
        "severity": ai_results["severity"],
        "priority_score": ai_results["priority_score"],
        "status": "pending",
        "citizen_id": str(current_user.id),
        "created_at": datetime.utcnow(),
        "assigned_contractor_id": None,
        "contractor_progress": None,
        "contractor_notes": None,
        "admin_approved": False,
        "completed_at": None
    }

@router.get("/contractors", response_model=List[dict])
async def list_contractors(
    current_user: UserModel = Depends(get_current_user)
):
    """Get list of all contractors for admin to assign"""
    if current_user.role != UserRole.AUTHORITY:
        raise HTTPException(status_code=403, detail="Only admin can view contractors")
    
    db = get_database()
    cursor = db.users.find({"role": "contractor"})
    contractors = await cursor.to_list(length=100)
    
    return [{"id": str(c.get("_id")), "full_name": c.get("full_name", ""), "email": c.get("email", "")} for c in contractors]

@router.post("/{complaint_id}/assign", response_model=ComplaintResponse)
async def assign_contractor(
    complaint_id: str,
    contractor_id: str = Form(...),
    current_user: UserModel = Depends(get_current_user)
):
    """Admin assigns contractor to a complaint"""
    if current_user.role != UserRole.AUTHORITY:
        raise HTTPException(status_code=403, detail="Only admin can assign contractors")
    
    db = get_database()
    result = await db.complaints.update_one(
        {"_id": ObjectId(complaint_id)},
        {"$set": {
            "assigned_contractor_id": contractor_id,
            "status": "in_progress",
            "contractor_progress": "not_started"
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    complaint = await db.complaints.find_one({"_id": ObjectId(complaint_id)})
    return format_complaint_response(complaint)

@router.post("/{complaint_id}/progress", response_model=ComplaintResponse)
async def update_progress(
    complaint_id: str,
    progress: str = Form(...),
    notes: Optional[str] = Form(None),
    current_user: UserModel = Depends(get_current_user)
):
    """Contractor updates progress on assigned complaint"""
    db = get_database()
    complaint = await db.complaints.find_one({"_id": ObjectId(complaint_id)})
    
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    if str(current_user.id) != complaint.get("assigned_contractor_id"):
        raise HTTPException(status_code=403, detail="Not assigned to this complaint")
    
    update_data = {
        "contractor_progress": progress,
        "contractor_notes": notes
    }
    
    if progress == "completed":
        update_data["status"] = "resolved"
        update_data["completed_at"] = datetime.utcnow()
    
    await db.complaints.update_one(
        {"_id": ObjectId(complaint_id)},
        {"$set": update_data}
    )
    
    complaint = await db.complaints.find_one({"_id": ObjectId(complaint_id)})
    return format_complaint_response(complaint)

@router.post("/{complaint_id}/approve", response_model=ComplaintResponse)
async def approve_completion(
    complaint_id: str,
    current_user: UserModel = Depends(get_current_user)
):
    """Admin approves contractor's completion of work"""
    if current_user.role != UserRole.AUTHORITY:
        raise HTTPException(status_code=403, detail="Only admin can approve")
    
    db = get_database()
    complaint = await db.complaints.find_one({"_id": ObjectId(complaint_id)})
    
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    if complaint.get("contractor_progress") != "completed":
        raise HTTPException(status_code=400, detail="Work not marked as completed by contractor")
    
    await db.complaints.update_one(
        {"_id": ObjectId(complaint_id)},
        {"$set": {"admin_approved": True, "status": "resolved"}}
    )
    
    complaint = await db.complaints.find_one({"_id": ObjectId(complaint_id)})
    return format_complaint_response(complaint)

def format_complaint_response(c: dict) -> dict:
    """Helper to format complaint dict to response schema"""
    return {
        "id": str(c.get("_id", "")),
        "title": c.get("title", ""),
        "description": c.get("description", ""),
        "latitude": c.get("latitude"),
        "longitude": c.get("longitude"),
        "image_url": c.get("image_url"),
        "category": c.get("category"),
        "severity": c.get("severity"),
        "priority_score": c.get("priority_score"),
        "status": c.get("status", "pending"),
        "citizen_id": c.get("citizen_id", ""),
        "created_at": c.get("created_at", datetime.utcnow()),
        "assigned_contractor_id": c.get("assigned_contractor_id"),
        "contractor_progress": c.get("contractor_progress"),
        "contractor_notes": c.get("contractor_notes"),
        "admin_approved": c.get("admin_approved", False),
        "completed_at": c.get("completed_at")
    }

@router.get("/", response_model=List[ComplaintResponse])
async def list_complaints(
    current_user: UserModel = Depends(get_current_user)
):
    db = get_database()
    query = {}
    
    # Contractors see only their assigned complaints
    if current_user.role == UserRole.CONTRACTOR:
        query["assigned_contractor_id"] = str(current_user.id)
    elif current_user.role != UserRole.AUTHORITY:
        # Citizens see only their own complaints
        query["citizen_id"] = str(current_user.id)
    # Admin sees all complaints (no filter)
    
    # Sort by created_at descending (newest first)
    cursor = db.complaints.find(query).sort("created_at", -1)
    complaints = await cursor.to_list(length=100)
    
    return [format_complaint_response(c) for c in complaints]
