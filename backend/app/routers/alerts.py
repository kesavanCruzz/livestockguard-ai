from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from backend.app.database import get_db
from backend.app import models, schemas, security

router = APIRouter(prefix="/alerts", tags=["alerts"])

@router.get("/", response_model=List[schemas.Alert])
def get_alerts(
    status_filter: Optional[str] = Query(None, alias="status"),
    severity_filter: Optional[str] = Query(None, alias="severity"),
    category_filter: Optional[str] = Query(None, alias="category"),
    animal_id: Optional[int] = None,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    query = db.query(models.Alert).join(models.Animal)
    
    if status_filter:
        query = query.filter(models.Alert.status == status_filter)
    if severity_filter:
        query = query.filter(models.Alert.severity == severity_filter)
    if category_filter:
        query = query.filter(models.Alert.category == category_filter)
    if animal_id is not None:
        query = query.filter(models.Alert.animal_id == animal_id)
        
    return query.order_by(models.Alert.timestamp.desc()).limit(limit).all()

@router.patch("/{alert_id}", response_model=schemas.Alert)
def update_alert_status(
    alert_id: int,
    status_update: schemas.AlertUpdateStatus,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    # Retrieve Alert
    alert = db.query(models.Alert).filter(models.Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    # Check authorization (viewer can only view; vets/admins can edit alert status)
    if current_user.role == "viewer":
        raise HTTPException(status_code=403, detail="Viewer role cannot update alert status")
        
    alert.status = status_update.status
    if status_update.resolution_notes:
        alert.resolution_notes = status_update.resolution_notes
        
    if status_update.status == "resolved":
        alert.resolved_at = datetime.utcnow()
        if not alert.assigned_vet_id:
            # Auto-assign to current vet if resolving
            alert.assigned_vet_id = current_user.id
            
    db.commit()
    db.refresh(alert)
    
    # Update Animal overall status dynamically based on remaining active alerts
    animal = db.query(models.Animal).filter(models.Animal.id == alert.animal_id).first()
    if animal:
        active_alerts = (
            db.query(models.Alert)
            .filter(models.Alert.animal_id == animal.id)
            .filter(models.Alert.status.in_(["new", "acknowledged"]))
            .all()
        )
        
        if not active_alerts:
            animal.status = "healthy"
        else:
            # If there's any active high-severity alert, status is sick
            has_high = any(a.severity == "high" for a in active_alerts)
            if has_high:
                animal.status = "sick"
            else:
                animal.status = "suspect"
        db.commit()
        db.refresh(alert) # Refresh to load updated animal
        
    return alert

@router.post("/{alert_id}/assign", response_model=schemas.Alert)
def assign_alert(
    alert_id: int,
    assignment: schemas.AlertAssignVet,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin", "vet"]))
):
    alert = db.query(models.Alert).filter(models.Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    # Check if user being assigned is actually a vet or admin
    vet_user = db.query(models.User).filter(models.User.id == assignment.assigned_vet_id).first()
    if not vet_user or vet_user.role not in ["vet", "admin"]:
        raise HTTPException(
            status_code=400, 
            detail="Can only assign alerts to users with Vet or Admin roles"
        )
        
    alert.assigned_vet_id = assignment.assigned_vet_id
    db.commit()
    db.refresh(alert)
    return alert
