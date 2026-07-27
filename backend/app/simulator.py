import asyncio
import random
import datetime
from sqlalchemy.orm import Session
from typing import Dict, Any, List

from backend.app.database import SessionLocal
from backend.app import models, schemas
from backend.app.routers.ws import manager
from ml.data_generator import generate_normal_reading, generate_anomaly_reading
from ml.model import detector

# Global simulation speed controller
SIMULATION_DELAY = 5.0  # seconds
IS_RUNNING = True
DEMO_SPEED_ACTIVE = False # Speed up to 1.5s in demo mode

def get_delay():
    return 1.5 if DEMO_SPEED_ACTIVE else 5.0

async def start_simulation_loop():
    """Asynchronous loop that runs in the background of FastAPI and simulates sensors."""
    print("Simulation background worker started.")
    global IS_RUNNING
    
    # Introduce a short delay to let the app start up and seed
    await asyncio.sleep(2.0)
    
    while IS_RUNNING:
        try:
            # We create a new database session for this tick
            db: Session = SessionLocal()
            try:
                animals = db.query(models.Animal).all()
                if not animals:
                    # No animals yet, skip this tick
                    db.close()
                    await asyncio.sleep(get_delay())
                    continue
                
                # Fetch current settings from DB
                configs = db.query(models.SystemConfig).all()
                db_thresholds = {c.key: float(c.value) for c in configs}
                
                for animal in animals:
                    # Determine if we should inject an anomaly
                    # 4% chance per animal per tick to trigger an anomaly if they are healthy
                    should_inject = random.random() < 0.04 and animal.status == "healthy"
                    
                    # Generate vitals
                    if should_inject:
                        anomaly_type = random.choice(["fever", "lethargy", "digestive", "heat_stress"])
                        vitals, reason = generate_anomaly_reading(animal.breed, anomaly_type)
                    else:
                        vitals = generate_normal_reading(animal.breed)
                        reason = "Normal vitals"
                        
                    # Fetch recent history (last 6 readings) for features
                    history_readings = (
                        db.query(models.SensorReading)
                        .filter(models.SensorReading.animal_id == animal.id)
                        .order_by(models.SensorReading.timestamp.desc())
                        .limit(6)
                        .all()
                    )
                    history_list = []
                    for h in reversed(history_readings):
                        history_list.append({
                            "heart_rate": h.heart_rate,
                            "temperature": h.temperature,
                            "activity_level": h.activity_level,
                            "rumination_time": h.rumination_time,
                            "feeding_frequency": h.feeding_frequency
                        })
                        
                    # Evaluate using ML engine & statistical thresholds
                    score, is_anomaly, severity, model_reason = detector.score_reading(
                        vitals, 
                        animal.breed, 
                        history_list, 
                        db_thresholds
                    )
                    
                    # Create reading
                    reading = models.SensorReading(
                        animal_id=animal.id,
                        timestamp=datetime.datetime.utcnow(),
                        heart_rate=vitals["heart_rate"],
                        temperature=vitals["temperature"],
                        activity_level=vitals["activity_level"],
                        rumination_time=vitals["rumination_time"],
                        feeding_frequency=vitals["feeding_frequency"],
                        anomaly_score=score,
                        is_anomaly=is_anomaly
                    )
                    db.add(reading)
                    db.flush() # Populate reading.id
                    
                    # Process Alerts if anomalous
                    alert_created = None
                    if is_anomaly:
                        # Determine category
                        category = "Health"
                        if "Fever" in model_reason:
                            category = "Fever"
                        elif "Lethargy" in model_reason:
                            category = "Lethargy"
                        elif "Digestive" in model_reason:
                            category = "Digestive"
                        elif "HR" in model_reason or "Heart" in model_reason:
                            category = "HeartRate"
                            
                        # Check if there is already an active alert of the same category
                        existing_alert = (
                            db.query(models.Alert)
                            .filter(models.Alert.animal_id == animal.id)
                            .filter(models.Alert.category == category)
                            .filter(models.Alert.status.in_(["new", "acknowledged"]))
                            .first()
                        )
                        
                        if not existing_alert:
                            # Create new alert
                            alert = models.Alert(
                                animal_id=animal.id,
                                reading_id=reading.id,
                                timestamp=datetime.datetime.utcnow(),
                                severity=severity,
                                category=category,
                                message=model_reason,
                                status="new"
                            )
                            db.add(alert)
                            db.flush() # Populate alert.id
                            alert_created = alert
                            
                            # Update animal status
                            if severity == "high":
                                animal.status = "sick"
                            else:
                                animal.status = "suspect"
                    else:
                        # If normal and animal was sick/suspect, check if any active alerts remain
                        # If no active alerts, resolve animal status to healthy
                        active_alerts_count = (
                            db.query(models.Alert)
                            .filter(models.Alert.animal_id == animal.id)
                            .filter(models.Alert.status.in_(["new", "acknowledged"]))
                            .count()
                        )
                        if active_alerts_count == 0 and animal.status != "healthy":
                            animal.status = "healthy"
                            
                    db.commit()
                    
                    # --- BroadCast updates over WebSocket ---
                    
                    # 1. Serialized reading broadcast
                    reading_data = {
                        "id": reading.id,
                        "animal_id": reading.animal_id,
                        "timestamp": reading.timestamp.isoformat() + "Z",
                        "heart_rate": reading.heart_rate,
                        "temperature": reading.temperature,
                        "activity_level": reading.activity_level,
                        "rumination_time": reading.rumination_time,
                        "feeding_frequency": reading.feeding_frequency,
                        "anomaly_score": reading.anomaly_score,
                        "is_anomaly": reading.is_anomaly
                    }
                    
                    await manager.broadcast({
                        "type": "reading",
                        "data": reading_data
                    })
                    
                    # 2. Serialized alert broadcast if created
                    if alert_created:
                        alert_data = {
                            "id": alert_created.id,
                            "animal_id": alert_created.animal_id,
                            "reading_id": alert_created.reading_id,
                            "timestamp": alert_created.timestamp.isoformat() + "Z",
                            "severity": alert_created.severity,
                            "category": alert_created.category,
                            "message": alert_created.message,
                            "status": alert_created.status,
                            "animal": {
                                "id": animal.id,
                                "tag_id": animal.tag_id,
                                "name": animal.name,
                                "breed": animal.breed,
                                "status": animal.status,
                                "age_months": animal.age_months,
                                "weight_kg": animal.weight_kg,
                                "breed_temp_baseline": animal.breed_temp_baseline,
                                "breed_hr_baseline": animal.breed_hr_baseline
                            }
                        }
                        await manager.broadcast({
                            "type": "alert",
                            "data": alert_data
                        })
                        
                # 3. Broadcast updated global stats and livestock status grid
                # Calculate KPIs
                total_count = db.query(models.Animal).count()
                if total_count > 0:
                    healthy_cnt = db.query(models.Animal).filter(models.Animal.status == "healthy").count()
                    active_alerts = db.query(models.Alert).filter(models.Alert.status.in_(["new", "acknowledged"])).count()
                    
                    # Average temp/hr of latest readings
                    subq = db.query(models.SensorReading.animal_id, func.max(models.SensorReading.timestamp).label("max_ts")).group_by(models.SensorReading.animal_id).subquery()
                    from sqlalchemy import func
                    avg_v = db.query(func.avg(models.SensorReading.temperature), func.avg(models.SensorReading.heart_rate)).join(subq, (models.SensorReading.animal_id == subq.c.animal_id) & (models.SensorReading.timestamp == subq.c.max_ts)).first()
                    
                    avg_temp = round(avg_v[0], 2) if avg_v and avg_v[0] else 38.7
                    avg_hr = round(avg_v[1], 1) if avg_v and avg_v[1] else 71.2
                    
                    stats_data = {
                        "total_animals": total_count,
                        "healthy_percentage": round((healthy_cnt / total_count) * 100.0, 1),
                        "active_alerts_count": active_alerts,
                        "avg_temperature": avg_temp,
                        "avg_heart_rate": avg_hr
                    }
                    await manager.broadcast({
                        "type": "stats",
                        "data": stats_data
                    })
                    
            except Exception as e:
                print(f"Error in simulator db processing: {e}")
                db.rollback()
            finally:
                db.close()
                
            await asyncio.sleep(get_delay())
            
        except Exception as e:
            print(f"Simulator thread crashed: {e}. Restarting...")
            await asyncio.sleep(get_delay())
