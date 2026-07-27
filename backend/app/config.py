import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "LivestockGuard AI"
    API_V1_STR: str = "/api"
    
    # Auth settings
    SECRET_KEY: str = os.getenv("SECRET_KEY", "supersecret_livestockguard_key_2026_change_me")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database settings
    # SQLite local dev default, PostgreSQL in production/docker
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./livestockguard.db"
    )
    
    # Simulation settings
    SIMULATION_INTERVAL_SECONDS: float = 5.0
    DEMO_MODE: bool = True
    
    class Config:
        case_sensitive = True

settings = Settings()
