import os
import base64
import json
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from pydantic import BaseModel
from groq import Groq
from dotenv import load_dotenv
import uvicorn
from typing import Optional

from ultralytics import YOLO
import numpy as np
import cv2

load_dotenv()

app = FastAPI(title="Groq AI Services API")
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

_yolo_model: Optional[YOLO] = None

def get_yolo_model() -> YOLO:
    global _yolo_model
    if _yolo_model is None:
        weights_path = os.getenv("YOLO_WEIGHTS_PATH", "yolov8n.pt")
        _yolo_model = YOLO(weights_path)
    return _yolo_model

def _decode_image(image_bytes: bytes):
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Invalid image data")
    return img

def _yolo_detect_issue(image_bytes: bytes) -> dict:
    model = get_yolo_model()
    img = _decode_image(image_bytes)
    results = model(img)
    r0 = results[0]

    # Default fallback (pretrained coco weights won't detect potholes specifically)
    best_label = "unknown"
    best_conf = 0.0

    if getattr(r0, "boxes", None) is not None and r0.boxes is not None and len(r0.boxes) > 0:
        confs = r0.boxes.conf.cpu().numpy().tolist()
        clss = r0.boxes.cls.cpu().numpy().tolist()
        names = r0.names if hasattr(r0, "names") else {}

        best_idx = int(np.argmax(confs))
        best_conf = float(confs[best_idx])
        cls_id = int(clss[best_idx])
        best_label = names.get(cls_id, str(cls_id))

    return {
        "category": best_label,
        "confidence": best_conf,
    }

@app.post("/detect-issue")
async def detect_issue(file: UploadFile = File(...)):
    """YOLO-based detection endpoint."""
    try:
        image_bytes = await file.read()
        yolo_data = _yolo_detect_issue(image_bytes)
        return yolo_data
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

class NLPRequest(BaseModel):
    text: str

class PriorityRequest(BaseModel):
    severity: str
    location_importance: int
    complaint_count: int
    category: str

def encode_image(image_bytes):
    return base64.b64encode(image_bytes).decode('utf-8')

@app.post("/detect-and-analyze")
async def detect_and_analyze(
    file: Optional[UploadFile] = File(None), 
    description: str = Form(...)
):
    """
    Uses Groq LLaVA (Vision) to detect issues from images and analyze text.
    If no image is provided, it falls back to text-only analysis.
    """
    try:
        # If an image is provided, use YOLO locally (avoids Groq vision model availability issues).
        if file:
            image_bytes = await file.read()
            yolo_data = _yolo_detect_issue(image_bytes)
            category_from_image = yolo_data.get("category", "unknown")

            # Use Groq text model for severity/explanation (text-only)
            prompt = f"""
            Analyze the following community complaint:
            "{description}"

            Detected from image (may be generic if using COCO weights): "{category_from_image}".

            Identify:
            1. Category (pothole, garbage, water_leakage, broken_pole, etc.)
            2. Severity (low, medium, high)
            
            Return ONLY a JSON object with keys: 'category', 'severity', 'explanation'.
            """

            completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0,
                response_format={"type": "json_object"}
            )
            result = json.loads(completion.choices[0].message.content)

            # Prefer Groq category, but attach YOLO detection meta.
            result["yolo"] = yolo_data
            return result

        # Text-only
        prompt = f"""
        Analyze the following community complaint:
        "{description}"
        
        Identify:
        1. Category (pothole, garbage, water_leakage, broken_pole, etc.)
        2. Severity (low, medium, high)
        
        Return ONLY a JSON object with keys: 'category', 'severity', 'explanation'.
        """

        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            response_format={"type": "json_object"}
        )
        return json.loads(completion.choices[0].message.content)

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict-priority")
async def predict_priority(request: PriorityRequest):
    """
    Uses Groq to calculate a priority score (1-10) based on factors.
    """
    try:
        prompt = f"""
        Calculate a priority score (1-10) for a community issue with:
        - Category: {request.category}
        - Severity: {request.severity}
        - Location Importance Score (1-5): {request.location_importance}
        - Number of similar complaints: {request.complaint_count}
        
        Consider public safety and urgency.
        Return ONLY a JSON object with key: 'priority_score' (integer).
        """
        
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            response_format={"type": "json_object"}
        )
        
        return json.loads(completion.choices[0].message.content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
