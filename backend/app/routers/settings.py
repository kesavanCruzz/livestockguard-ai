from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict

from backend.app.database import get_db
from backend.app import models, security
from ml.model import DEFAULT_THRESHOLDS

router = APIRouter(prefix="/settings", tags=["settings"])

@router.get("/", response_model=Dict[str, float])
def get_settings(db: Session = Depends(get_db), current_user: models.User = Depends(security.get_current_user)):
    configs = db.query(models.SystemConfig).all()
    config_dict = {c.key: float(c.value) for c in configs}
    
    # Merge defaults for any missing key
    response = {}
    for key, val in DEFAULT_THRESHOLDS.items():
        response[key] = config_dict.get(key, val)
        
    return response

@router.put("/", response_model=Dict[str, float])
def update_settings(
    new_thresholds: Dict[str, float],
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin"]))
):
    for key, val in new_thresholds.items():
        if key not in DEFAULT_THRESHOLDS:
            raise HTTPException(status_code=400, detail=f"Invalid configuration key '{key}'")
            
        config = db.query(models.SystemConfig).filter(models.SystemConfig.key == key).first()
        if config:
            config.value = str(val)
        else:
            config = models.SystemConfig(key=key, value=str(val))
            db.add(config)
            
    db.commit()
    
    # Return updated configuration
    configs = db.query(models.SystemConfig).all()
    return {c.key: float(c.value) for c in configs}
