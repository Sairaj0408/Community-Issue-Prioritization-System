from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config.settings import settings
from app.database.connection import connect_to_mongo, close_mongo_connection

app = FastAPI(title=settings.PROJECT_NAME)

# 1. CORS Middleware (Must be FIRST)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Database Events
@app.on_event("startup")
async def startup_db_client():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_db_client():
    await close_mongo_connection()

# 3. Include Routes (After Middleware)
from app.routes import auth_routes, complaint_routes
app.include_router(auth_routes.router, prefix=settings.API_V1_STR)
app.include_router(complaint_routes.router, prefix=settings.API_V1_STR)

@app.get("/")
async def root():
    return {"message": "Welcome to Community Issue Prioritization System API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
