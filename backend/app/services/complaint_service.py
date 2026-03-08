import httpx
from app.config.settings import settings

AI_SERVICE_URL = "http://localhost:8001"

async def get_ai_analysis(description: str, image_file_bytes: bytes = None):
    async with httpx.AsyncClient() as client:
        # Combined Vision + NLP Analysis using Groq
        files = None
        if image_file_bytes:
            files = {'file': ('image.jpg', image_file_bytes, 'image/jpeg')}
        
        data = {'description': description}
        
        ai_res = await client.post(
            f"{AI_SERVICE_URL}/detect-and-analyze", 
            data=data,
            files=files
        )
        ai_res.raise_for_status()
        ai_data = ai_res.json()
        
        # Ensure required keys exist with defaults
        category = ai_data.get("category", "other")
        severity = ai_data.get("severity", "medium")
        
        # Priority Prediction
        priority_res = await client.post(f"{AI_SERVICE_URL}/predict-priority", json={
            "severity": severity,
            "location_importance": 1, # Default
            "complaint_count": 1,
            "category": category
        })
        priority_res.raise_for_status()
        priority_data = priority_res.json()
        
        return {
            "category": category,
            "severity": severity,
            "priority_score": priority_data.get("priority_score", 5)
        }
