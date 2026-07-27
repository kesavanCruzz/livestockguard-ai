import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="viewer")  # admin, vet, viewer
    full_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    assigned_alerts = relationship("Alert", back_populates="assigned_vet", foreign_keys="[Alert.assigned_vet_id]")
    vet_notes = relationship("VetNote", back_populates="vet")


class Animal(Base):
    __tablename__ = "animals"

    id = Column(Integer, primary_key=True, index=True)
    tag_id = Column(String(50), unique=True, index=True, nullable=False)  # e.g. "L-001"
    name = Column(String(100), nullable=False)
    breed = Column(String(100), nullable=False)  # e.g. "Holstein Cow", "Merino Sheep"
    age_months = Column(Integer, nullable=False)
    weight_kg = Column(Float, nullable=False)
    status = Column(String(20), default="healthy")  # healthy, suspect, sick
    breed_temp_baseline = Column(Float, nullable=False)
    breed_hr_baseline = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    readings = relationship("SensorReading", back_populates="animal", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="animal", cascade="all, delete-orphan")
    notes = relationship("VetNote", back_populates="animal", cascade="all, delete-orphan")


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    animal_id = Column(Integer, ForeignKey("animals.id", ondelete="CASCADE"), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    
    # Raw Vitals
    heart_rate = Column(Float, nullable=False)
    temperature = Column(Float, nullable=False)
    activity_level = Column(Float, nullable=False)
    rumination_time = Column(Float, nullable=False)
    feeding_frequency = Column(Float, nullable=False)
    
    # ML Scoring
    anomaly_score = Column(Float, default=0.0)
    is_anomaly = Column(Boolean, default=False)

    # Relationships
    animal = relationship("Animal", back_populates="readings")
    alert = relationship("Alert", back_populates="reading", uselist=False)


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    animal_id = Column(Integer, ForeignKey("animals.id", ondelete="CASCADE"), nullable=False)
    reading_id = Column(Integer, ForeignKey("sensor_readings.id", ondelete="CASCADE"), nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    
    severity = Column(String(20), default="low")  # low, medium, high
    category = Column(String(50), nullable=False)  # Fever, Lethargy, Digestive, HeartRate
    message = Column(Text, nullable=False)
    status = Column(String(20), default="new")  # new, acknowledged, resolved
    
    assigned_vet_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    # Relationships
    animal = relationship("Animal", back_populates="alerts")
    reading = relationship("SensorReading", back_populates="alert")
    assigned_vet = relationship("User", back_populates="assigned_alerts", foreign_keys=[assigned_vet_id])


class VetNote(Base):
    __tablename__ = "vet_notes"

    id = Column(Integer, primary_key=True, index=True)
    animal_id = Column(Integer, ForeignKey("animals.id", ondelete="CASCADE"), nullable=False)
    vet_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    note = Column(Text, nullable=False)

    # Relationships
    animal = relationship("Animal", back_populates="notes")
    vet = relationship("User", back_populates="vet_notes")


class SystemConfig(Base):
    __tablename__ = "system_config"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, index=True, nullable=False)
    value = Column(String(255), nullable=False)
