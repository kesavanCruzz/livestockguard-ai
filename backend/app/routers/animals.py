from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List, Optional

from backend.app.database import get_db
from backend.app import models, schemas, security

router = APIRouter(prefix="/animals", tags=["animals"])

@router.get("/", response_model=List[schemas.Animal])
def get_animals(
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    breed_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    query = db.query(models.Animal)
    
    if search:
        query = query.filter(
            (models.Animal.name.ilike(f"%{search}%")) | 
            (models.Animal.tag_id.ilike(f"%{search}%"))
        )
    if status_filter:
        query = query.filter(models.Animal.status == status_filter)
    if breed_filter:
        query = query.filter(models.Animal.breed == breed_filter)
        
    return query.all()

@router.get("/stats", response_model=schemas.DashboardStats)
def get_herd_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    total = db.query(models.Animal).count()
    if total == 0:
        return {
            "total_animals": 0,
            "healthy_percentage": 100.0,
            "active_alerts_count": 0,
            "avg_temperature": 38.8,
            "avg_heart_rate": 72.0
        }
        
    healthy_count = db.query(models.Animal).filter(models.Animal.status == "healthy").count()
    healthy_pct = round((healthy_count / total) * 100.0, 1)
    
    active_alerts = db.query(models.Alert).filter(models.Alert.status.in_(["new", "acknowledged"])).count()
    
    # Calculate average vitals from last reading of each animal
    # We query the latest reading for each animal
    subquery = (
        db.query(
            models.SensorReading.animal_id,
            func.max(models.SensorReading.timestamp).label("max_ts")
        )
        .group_by(models.SensorReading.animal_id)
        .subquery()
    )
    
    avg_vitals = (
        db.query(
            func.avg(models.SensorReading.temperature).label("avg_temp"),
            func.avg(models.SensorReading.heart_rate).label("avg_hr")
        )
        .join(
            subquery,
            (models.SensorReading.animal_id == subquery.c.animal_id) &
            (models.SensorReading.timestamp == subquery.c.max_ts)
        )
        .first()
    )
    
    # Fallback to breed defaults if no readings exist
    avg_temp = round(avg_vitals.avg_temp, 2) if avg_vitals and avg_vitals.avg_temp else 38.75
    avg_hr = round(avg_vitals.avg_hr, 1) if avg_vitals and avg_vitals.avg_hr else 71.5
    
    return {
        "total_animals": total,
        "healthy_percentage": healthy_pct,
        "active_alerts_count": active_alerts,
        "avg_temperature": avg_temp,
        "avg_heart_rate": avg_hr
    }

@router.get("/{animal_id}", response_model=schemas.Animal)
def get_animal(
    animal_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    animal = db.query(models.Animal).filter(models.Animal.id == animal_id).first()
    if not animal:
        raise HTTPException(status_code=404, detail="Animal not found")
    return animal

@router.post("/", response_model=schemas.Animal, status_code=status.HTTP_201_CREATED)
def create_animal(
    animal_in: schemas.AnimalCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin", "vet"]))
):
    db_animal = db.query(models.Animal).filter(models.Animal.tag_id == animal_in.tag_id).first()
    if db_animal:
        raise HTTPException(status_code=400, detail="Animal with this Tag ID already exists")
        
    db_animal = models.Animal(**animal_in.dict())
    db.add(db_animal)
    db.commit()
    db.refresh(db_animal)
    return db_animal

@router.put("/{animal_id}", response_model=schemas.Animal)
def update_animal(
    animal_id: int,
    animal_in: schemas.AnimalCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin", "vet"]))
):
    animal = db.query(models.Animal).filter(models.Animal.id == animal_id).first()
    if not animal:
        raise HTTPException(status_code=404, detail="Animal not found")
        
    # Update fields
    for field, value in animal_in.dict().items():
        setattr(animal, field, value)
        
    db.commit()
    db.refresh(animal)
    return animal

@router.delete("/{animal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_animal(
    animal_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin"]))
):
    animal = db.query(models.Animal).filter(models.Animal.id == animal_id).first()
    if not animal:
        raise HTTPException(status_code=404, detail="Animal not found")
    db.delete(animal)
    db.commit()
    return None

@router.get("/{animal_id}/trends", response_model=List[schemas.SensorReading])
def get_animal_trends(
    animal_id: int,
    range_type: str = Query("24h", regex="^(24h|7d|30d)$"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    animal = db.query(models.Animal).filter(models.Animal.id == animal_id).first()
    if not animal:
        raise HTTPException(status_code=404, detail="Animal not found")
        
    now = datetime.utcnow()
    if range_type == "24h":
        start_time = now - timedelta(hours=24)
        subsample_rate = 1  # Get all readings
    elif range_type == "7d":
        start_time = now - timedelta(days=7)
        subsample_rate = 12  # For 5s intervals, we subsample to avoid huge lists
    else:
        start_time = now - timedelta(days=30)
        subsample_rate = 48
        
    # Query readings in range
    readings = (
        db.query(models.SensorReading)
        .filter(models.SensorReading.animal_id == animal_id)
        .filter(models.SensorReading.timestamp >= start_time)
        .order_by(models.SensorReading.timestamp.asc())
        .all()
    )
    
    # Subsample if necessary
    if len(readings) > 150:
        # Take at most 150 points evenly distributed
        step = max(1, len(readings) // 150)
        readings = readings[::step]
        
    return readings

# --- Vet Notes Endpoints ---

@router.get("/{animal_id}/notes", response_model=List[schemas.VetNote])
def get_animal_notes(
    animal_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    return (
        db.query(models.VetNote)
        .filter(models.VetNote.animal_id == animal_id)
        .order_by(models.VetNote.timestamp.desc())
        .all()
    )

@router.post("/{animal_id}/notes", response_model=schemas.VetNote, status_code=status.HTTP_201_CREATED)
def create_animal_note(
    animal_id: int,
    note_in: schemas.VetNoteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin", "vet"]))
):
    animal = db.query(models.Animal).filter(models.Animal.id == animal_id).first()
    if not animal:
        raise HTTPException(status_code=404, detail="Animal not found")
        
    db_note = models.VetNote(
        animal_id=animal_id,
        vet_id=current_user.id,
        note=note_in.note
    )
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note

@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vet_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.RoleChecker(["admin", "vet"]))
):
    note = db.query(models.VetNote).filter(models.VetNote.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
        
    # Vet can delete their own note; Admin can delete any
    if current_user.role == "vet" and note.vet_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own notes")
        
    db.delete(note)
    db.commit()
    return None
