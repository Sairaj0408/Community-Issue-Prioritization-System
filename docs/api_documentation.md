# API Documentation

## Auth Routes
- `POST /api/v1/auth/register`: Register a new user.
- `POST /api/v1/auth/login`: Login and get JWT token.

## Complaint Routes
- `POST /api/v1/complaints/`: Submit a new complaint (triggers AI analysis).
- `GET /api/v1/complaints/`: List complaints (filtered by user role).

## AI Service Routes (Internal)
- `POST /detect-issue`: YOLOv8 image detection.
- `POST /analyze-complaint`: NLP text analysis.
- `POST /predict-priority`: ML priority scoring.
