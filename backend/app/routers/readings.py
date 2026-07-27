from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from backend.app.database import get_db
from backend.app import models, schemas, security

router = APIRouter(prefix="/readings", tags=["readings"])

@router.get("/", response_model=List[schemas.SensorReading])
def get_readings(
    animal_id: Optional[int] = None,
    is_anomaly: Optional[bool] = None,
    limit: int = Query(50, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    query = db.query(models.SensorReading)
    
    if animal_id is not None:
        query = query.filter(models.SensorReading.animal_id == animal_id)
    if is_anomaly is not None:
        query = query.filter(models.SensorReading.is_anomaly == is_anomaly)
        
    return query.order_by(models.SensorReading.timestamp.desc()).limit(limit).all()
