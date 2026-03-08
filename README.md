# Community Issue Prioritization System

This is a 3-layer AI system for reporting and prioritizing community issues like potholes, garbage, and water leakage.

## Architecture
- **React Frontend**: User-friendly dashboard for citizens and authorities.
- **FastAPI Backend**: Main API handling business logic and data.
- **AI Services**: Dedicated service for Image Detection (YOLOv8), NLP, and Priority Prediction.

## Tech Stack
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Lucide React.
- **Backend**: Python, FastAPI, SQLAlchemy, PostgreSQL.
- **AI**: YOLOv8, Transformers, Scikit-learn.

## Setup

### Backend
1. `cd backend`
2. `pip install -r requirements.txt`
3. `python run.py`

### AI Services
1. `cd ai-services`
2. `pip install -r requirements.txt`
3. `python api/ai_api.py`

### Frontend
1. `cd frontend`
2. `npm install`
3. `npm run dev`
