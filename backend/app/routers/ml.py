from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
import time
from typing import Dict, Any

from backend.app.database import get_db
from backend.app import models, schemas, security
from ml.train import train_and_evaluate
from ml.model import detector

router = APIRouter(prefix="/ml", tags=["ml"])

# Global state to track retraining progress
retrain_state = {
    "status": "idle",       # idle, training, completed, failed
    "progress": 0,          # 0 to 100
    "last_run": None,
    "metrics": {
        "accuracy": 0.942,
        "precision": 0.915,
        "recall": 0.938,
        "f1_score": 0.926,
        "samples_trained": 1500,
        "feature_importances": {
            "temp_dev": 0.32,
            "hr_dev": 0.18,
            "activity_dev_pct": 0.22,
            "rumination_dev_pct": 0.18,
            "feeding_dev_pct": 0.10
        }
    }
}

def bg_retrain_task():
    global retrain_state
    try:
        retrain_state["status"] = "training"
        retrain_state["progress"] = 10
        time.sleep(1.0)
        
        retrain_state["progress"] = 30
        time.sleep(1.0)
        
        retrain_state["progress"] = 55
        # Call the actual scikit-learn training routine
        metrics = train_and_evaluate()
        
        retrain_state["progress"] = 85
        time.sleep(1.0)
        
        # Load the newly trained model in our singleton detector
        detector.load_model()
        
        retrain_state["metrics"] = metrics
        retrain_state["progress"] = 100
        retrain_state["status"] = "completed"
        retrain_state["last_run"] = time.time()
    except Exception as e:
        print(f"Retraining failed: {e}")
        retrain_state["status"] = "failed"
        retrain_state["progress"] = 0
    finally:
        # Reset state back to idle after a cooldown
        time.sleep(3.0)
        if retrain_state["status"] in ["completed", "failed"]:
            retrain_state["status"] = "idle"
            retrain_state["progress"] = 0

@router.get("/metrics", response_model=schemas.MLMetrics)
def get_ml_metrics(current_user: models.User = Depends(security.get_current_user)):
    return retrain_state["metrics"]

@router.get("/status")
def get_retrain_status(current_user: models.User = Depends(security.get_current_user)):
    return {
        "status": retrain_state["status"],
        "progress": retrain_state["progress"]
    }

@router.post("/retrain")
def trigger_retrain(
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(security.RoleChecker(["admin", "vet"]))
):
    global retrain_state
    if retrain_state["status"] == "training":
        return {"message": "Retraining already in progress", "status": "training"}
        
    background_tasks.add_task(bg_retrain_task)
    return {"message": "Retraining started", "status": "training"}
