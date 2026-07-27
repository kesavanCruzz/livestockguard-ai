import asyncio
from fastapi import FastAPI, Depends, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from backend.app.config import settings
from backend.app.database import engine, Base, SessionLocal
from backend.app.models import User
from backend.app.routers import auth, animals, readings, alerts, reports, settings as settings_router, ml, ws
from backend.app.security import get_current_user

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI-powered livestock health monitoring and anomaly detection platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Set up CORS middleware to allow cross-origin requests from Vite React app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict this to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Router Group
api_router = APIRouter(prefix=settings.API_V1_STR)
api_router.include_router(auth.router)
api_router.include_router(animals.router)
api_router.include_router(readings.router)
api_router.include_router(alerts.router)
api_router.include_router(reports.router)
api_router.include_router(settings_router.router)
api_router.include_router(ml.router)

# Mount REST API router group
app.include_router(api_router)

# Mount WebSocket router directly (since WS endpoints usually don't use prefixes)
app.include_router(ws.router)

@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "message": "Welcome to LivestockGuard AI API",
        "docs": "/docs"
    }

# Dynamic demo mode toggle endpoints
@app.post("/api/demo/toggle")
def toggle_demo_mode(current_user: User = Depends(get_current_user)):
    from backend.app import simulator
    simulator.DEMO_SPEED_ACTIVE = not simulator.DEMO_SPEED_ACTIVE
    return {
        "demo_mode_active": simulator.DEMO_SPEED_ACTIVE,
        "current_interval_seconds": simulator.get_delay(),
        "message": f"Demo mode speed {'enabled (1.5s interval)' if simulator.DEMO_SPEED_ACTIVE else 'disabled (5s interval)'}"
    }

@app.get("/api/demo/status")
def get_demo_status(current_user: User = Depends(get_current_user)):
    from backend.app import simulator
    return {
        "demo_mode_active": simulator.DEMO_SPEED_ACTIVE,
        "current_interval_seconds": simulator.get_delay()
    }

@app.on_event("startup")
async def startup_event():
    # 1. Create tables if they do not exist
    Base.metadata.create_all(bind=engine)
    
    # 2. Automatically seed database if empty
    db: Session = SessionLocal()
    try:
        user_count = db.query(User).count()
        if user_count == 0:
            print("No users found. Initiating auto-seed...")
            from backend.app.seed import seed_db
            seed_db()
    except Exception as e:
        print(f"Error checking/seeding database on startup: {e}")
    finally:
        db.close()
        
    # 3. Spin up the background IoT simulation loop
    from backend.app.simulator import start_simulation_loop
    asyncio.create_task(start_simulation_loop())

@app.on_event("shutdown")
def shutdown_event():
    from backend.app import simulator
    simulator.IS_RUNNING = False
    print("Shutting down background workers.")
