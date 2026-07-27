import datetime
import random
from sqlalchemy.orm import Session
from backend.app.database import engine, Base, SessionLocal
from backend.app import models, security
from ml.data_generator import SPECIES_BASELINES, generate_normal_reading, generate_anomaly_reading

def seed_db():
    print("Recreating database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    try:
        # 1. Seed Users
        print("Seeding users...")
        users_to_create = [
            ("admin", "admin@livestockguard.ai", "admin123", "admin", "Kesav (Farm Admin)"),
            ("vet", "vet@livestockguard.ai", "vet123", "vet", "Dr. Sarah Mitchell"),
            ("viewer", "viewer@livestockguard.ai", "viewer123", "viewer", "John Doe (Viewer)")
        ]
        
        db_users = []
        for username, email, pwd, role, name in users_to_create:
            hashed_pwd = security.get_password_hash(pwd)
            user = models.User(
                username=username,
                email=email,
                hashed_password=hashed_pwd,
                role=role,
                full_name=name
            )
            db.add(user)
            db_users.append(user)
        db.flush() # Populate user IDs
        
        # 2. Seed System Configurations (Thresholds)
        print("Seeding thresholds...")
        from ml.model import DEFAULT_THRESHOLDS
        for key, val in DEFAULT_THRESHOLDS.items():
            config = models.SystemConfig(key=key, value=str(val))
            db.add(config)
            
        # 3. Seed Animals
        print("Seeding livestock...")
        animals_data = [
            ("Holstein Cow", "Bessie", "L-001", 34, 620.0),
            ("Holstein Cow", "Daisy", "L-002", 28, 580.0),
            ("Holstein Cow", "Clara", "L-003", 42, 650.0),
            ("Jersey Cow", "Bella", "L-004", 24, 450.0),
            ("Jersey Cow", "Buttercup", "L-005", 19, 410.0),
            ("Merino Sheep", "Dolly", "L-006", 18, 55.0),
            ("Merino Sheep", "Shawn", "L-007", 12, 48.0),
            ("Merino Sheep", "Wooly", "L-008", 22, 60.0),
            ("Merino Sheep", "Penelope", "L-009", 15, 52.0),
            ("Merino Sheep", "Lambert", "L-010", 8, 35.0),
            ("Nubian Goat", "Billy", "L-011", 30, 75.0),
            ("Nubian Goat", "Gilly", "L-012", 24, 68.0),
            ("Nubian Goat", "Capricorn", "L-013", 36, 80.0),
            ("Nubian Goat", "Kiddo", "L-014", 6, 22.0),
            ("Holstein Cow", "Molly", "L-015", 30, 600.0),
            ("Nubian Goat", "Nanny", "L-016", 18, 65.0)
        ]
        
        db_animals = []
        for breed, name, tag_id, age, weight in animals_data:
            baseline = SPECIES_BASELINES[breed]
            animal = models.Animal(
                tag_id=tag_id,
                name=name,
                breed=breed,
                age_months=age,
                weight_kg=weight,
                status="healthy",
                breed_temp_baseline=baseline["temp_mean"],
                breed_hr_baseline=baseline["hr_mean"]
            )
            db.add(animal)
            db_animals.append(animal)
        db.flush()
        
        # 4. Seed Sensor Readings and Alerts
        print("Generating historical vitals (50 readings per animal)...")
        now = datetime.datetime.utcnow()
        
        # We'll seed 50 hourly readings leading up to now
        for animal in db_animals:
            # We determine if this animal has an active anomaly today
            has_active_fever = (animal.tag_id == "L-001")      # Bessie Cow (Fever)
            has_active_bloat = (animal.tag_id == "L-006")      # Dolly Sheep (Digestive bloat)
            has_active_lethargy = (animal.tag_id == "L-011")   # Billy Goat (Lethargy/injury)
            
            for i in range(50):
                # Calculate reading timestamp
                ts = now - datetime.timedelta(hours=(50 - i))
                
                # Check if we should inject an anomaly for the last 5 readings
                is_anomaly_point = i >= 45 and (has_active_fever or has_active_bloat or has_active_lethargy)
                
                if is_anomaly_point:
                    if has_active_fever:
                        vitals, reason = generate_anomaly_reading(animal.breed, "fever")
                    elif has_active_bloat:
                        vitals, reason = generate_anomaly_reading(animal.breed, "digestive")
                    else:
                        vitals, reason = generate_anomaly_reading(animal.breed, "lethargy")
                    score = random.uniform(70.0, 95.0) if has_active_fever else random.uniform(55.0, 75.0)
                    is_anom = True
                else:
                    # Generate normal reading
                    vitals = generate_normal_reading(animal.breed)
                    # Let's add slight random variations to baseline score
                    score = random.uniform(5.0, 25.0)
                    is_anom = False
                    
                reading = models.SensorReading(
                    animal_id=animal.id,
                    timestamp=ts,
                    heart_rate=vitals["heart_rate"],
                    temperature=vitals["temperature"],
                    activity_level=vitals["activity_level"],
                    rumination_time=vitals["rumination_time"],
                    feeding_frequency=vitals["feeding_frequency"],
                    anomaly_score=round(score, 1),
                    is_anomaly=is_anom
                )
                db.add(reading)
                
                # If we are at the very last point, let's trigger active alerts & update statuses
                if i == 49 and is_anomaly_point:
                    db.flush() # Populate reading.id
                    
                    if has_active_fever:
                        category = "Fever"
                        severity = "high"
                        animal.status = "sick"
                    elif has_active_bloat:
                        category = "Digestive"
                        severity = "medium"
                        animal.status = "suspect"
                    else:
                        category = "Lethargy"
                        severity = "medium"
                        animal.status = "suspect"
                        
                    alert = models.Alert(
                        animal_id=animal.id,
                        reading_id=reading.id,
                        timestamp=ts,
                        severity=severity,
                        category=category,
                        message=reason,
                        status="new"
                    )
                    db.add(alert)
                    
        # 5. Seed Resolved Historical Alerts & Vet Notes
        print("Seeding resolved alerts and notes...")
        
        # Resolved Alert for Daisy Cow (L-002) - Fever resolved yesterday
        daisy = next(a for a in db_animals if a.tag_id == "L-002")
        reading_daisy = db.query(models.SensorReading).filter(models.SensorReading.animal_id == daisy.id).first()
        
        resolved_alert = models.Alert(
            animal_id=daisy.id,
            reading_id=reading_daisy.id,
            timestamp=now - datetime.timedelta(days=1),
            severity="medium",
            category="Fever",
            message="Elevated temp (39.7°C) indicating mild heat stress/fever",
            status="resolved",
            assigned_vet_id=db_users[1].id,  # Dr. Mitchell
            resolution_notes="Administered electrolytes and moved cow to shaded barn. Temperature returned to normal baseline.",
            resolved_at=now - datetime.timedelta(hours=18)
        )
        db.add(resolved_alert)
        
        # Vet note for Daisy Cow
        note_daisy = models.VetNote(
            animal_id=daisy.id,
            vet_id=db_users[1].id,
            timestamp=now - datetime.timedelta(hours=18),
            note="Checked Daisy's temp. Electrolytes did the trick. Back to normal activity. Alert resolved."
        )
        db.add(note_daisy)
        
        # Vet note for Bessie Cow (L-001) - Active fever checkup note
        bessie = next(a for a in db_animals if a.tag_id == "L-001")
        note_bessie = models.VetNote(
            animal_id=bessie.id,
            vet_id=db_users[1].id,
            timestamp=now - datetime.timedelta(hours=2),
            note="Bessie shows typical fever symptoms (temp 40.8°C). Suspect heat stress or respiratory infection. Administered anti-inflammatory. Need to monitor heart rate and activity levels over the next 24 hours."
        )
        db.add(note_bessie)
        
        db.commit()
        print("Database successfully seeded.")
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
