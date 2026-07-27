from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict
from datetime import datetime

# --- User Schemas ---
class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None
    role: str = "viewer"  # admin, vet, viewer

class UserCreate(UserBase):
    password: str

class UserUpdateRole(BaseModel):
    role: str

class User(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- Auth Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str
    full_name: Optional[str] = None

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

class LoginRequest(BaseModel):
    username: str
    password: str

# --- Animal Schemas ---
class AnimalBase(BaseModel):
    tag_id: str
    name: str
    breed: str
    age_months: int
    weight_kg: float
    breed_temp_baseline: float
    breed_hr_baseline: float

class AnimalCreate(AnimalBase):
    pass

class Animal(AnimalBase):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Sensor Reading Schemas ---
class SensorReadingBase(BaseModel):
    heart_rate: float
    temperature: float
    activity_level: float
    rumination_time: float
    feeding_frequency: float

class SensorReadingCreate(SensorReadingBase):
    animal_id: int
    timestamp: Optional[datetime] = None
    anomaly_score: Optional[float] = 0.0
    is_anomaly: Optional[bool] = False

class SensorReading(SensorReadingBase):
    id: int
    animal_id: int
    timestamp: datetime
    anomaly_score: float
    is_anomaly: bool

    class Config:
        from_attributes = True

# --- Alert Schemas ---
class AlertBase(BaseModel):
    severity: str
    category: str
    message: str
    status: str = "new"

class AlertUpdateStatus(BaseModel):
    status: str  # new, acknowledged, resolved
    resolution_notes: Optional[str] = None

class AlertAssignVet(BaseModel):
    assigned_vet_id: int

class Alert(AlertBase):
    id: int
    animal_id: int
    reading_id: Optional[int] = None
    timestamp: datetime
    assigned_vet_id: Optional[int] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    animal: Optional[Animal] = None
    assigned_vet: Optional[User] = None

    class Config:
        from_attributes = True

# --- Vet Note Schemas ---
class VetNoteBase(BaseModel):
    note: str

class VetNoteCreate(VetNoteBase):
    pass

class VetNote(VetNoteBase):
    id: int
    animal_id: int
    vet_id: int
    timestamp: datetime
    vet: Optional[User] = None

    class Config:
        from_attributes = True

# --- Dashboard & Stats Schemas ---
class DashboardStats(BaseModel):
    total_animals: int
    healthy_percentage: float
    active_alerts_count: int
    avg_temperature: float
    avg_heart_rate: float

class BreedStats(BaseModel):
    breed: str
    count: int
    healthy_count: int
    suspect_count: int
    sick_count: int

class AnomalyBreakdown(BaseModel):
    category: str
    count: int

class MLMetrics(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    feature_importances: Dict[str, float]
    samples_trained: int
