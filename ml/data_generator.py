import random
import numpy as np
from typing import Dict, Any, Tuple

# Species baselines
SPECIES_BASELINES = {
    "Holstein Cow": {
        "temp_mean": 38.6,
        "temp_std": 0.3,
        "hr_mean": 65.0,
        "hr_std": 6.0,
        "activity_mean": 90.0,
        "activity_std": 15.0,
        "rumination_mean": 480.0,
        "rumination_std": 40.0,
        "feeding_mean": 7.0,
        "feeding_std": 1.2
    },
    "Jersey Cow": {
        "temp_mean": 38.7,
        "temp_std": 0.3,
        "hr_mean": 68.0,
        "hr_std": 5.0,
        "activity_mean": 95.0,
        "activity_std": 12.0,
        "rumination_mean": 470.0,
        "rumination_std": 35.0,
        "feeding_mean": 8.0,
        "feeding_std": 1.0
    },
    "Merino Sheep": {
        "temp_mean": 39.1,
        "temp_std": 0.4,
        "hr_mean": 80.0,
        "hr_std": 7.0,
        "activity_mean": 80.0,
        "activity_std": 18.0,
        "rumination_mean": 420.0,
        "rumination_std": 50.0,
        "feeding_mean": 6.0,
        "feeding_std": 1.5
    },
    "Nubian Goat": {
        "temp_mean": 39.3,
        "temp_std": 0.4,
        "hr_mean": 83.0,
        "hr_std": 8.0,
        "activity_mean": 105.0,
        "activity_std": 20.0,
        "rumination_mean": 400.0,
        "rumination_std": 45.0,
        "feeding_mean": 7.0,
        "feeding_std": 1.3
    }
}

def generate_normal_reading(breed: str) -> Dict[str, float]:
    """Generates a normal vital sensor reading for a given breed/species."""
    baseline = SPECIES_BASELINES.get(breed, SPECIES_BASELINES["Holstein Cow"])
    
    reading = {
        "temperature": float(np.random.normal(baseline["temp_mean"], baseline["temp_std"])),
        "heart_rate": float(np.random.normal(baseline["hr_mean"], baseline["hr_std"])),
        "activity_level": float(max(10.0, np.random.normal(baseline["activity_mean"], baseline["activity_std"]))),
        "rumination_time": float(max(50.0, np.random.normal(baseline["rumination_mean"], baseline["rumination_std"]))),
        "feeding_frequency": float(max(1.0, np.random.normal(baseline["feeding_mean"], baseline["feeding_std"])))
    }
    
    # Clip values to realistic biological boundaries
    reading["temperature"] = round(max(36.0, min(42.0, reading["temperature"])), 2)
    reading["heart_rate"] = round(max(30.0, min(150.0, reading["heart_rate"])), 1)
    reading["activity_level"] = round(max(0.0, reading["activity_level"]), 1)
    reading["rumination_time"] = round(max(0.0, min(1440.0, reading["rumination_time"])), 1)
    reading["feeding_frequency"] = round(max(0.0, reading["feeding_frequency"]), 1)
    
    return reading

def generate_anomaly_reading(breed: str, anomaly_type: str) -> Tuple[Dict[str, float], str]:
    """
    Generates a vital reading indicating a specific anomaly state.
    Returns: (reading, reason_description)
    """
    reading = generate_normal_reading(breed)
    
    if anomaly_type == "fever":
        # Elevated temperature and heart rate, depressed activity, rumination and feeding
        reading["temperature"] = round(reading["temperature"] + random.uniform(1.5, 2.5), 2)
        reading["heart_rate"] = round(reading["heart_rate"] + random.uniform(15.0, 30.0), 1)
        reading["activity_level"] = round(reading["activity_level"] * random.uniform(0.3, 0.5), 1)
        reading["rumination_time"] = round(reading["rumination_time"] * random.uniform(0.5, 0.7), 1)
        reading["feeding_frequency"] = round(reading["feeding_frequency"] * random.uniform(0.3, 0.6), 1)
        reason = f"High body temp ({reading['temperature']}°C) and elevated heart rate ({reading['heart_rate']} bpm) indicating fever"
        
    elif anomaly_type == "lethargy":
        # Severe drop in activity level, mild drop in feeding/rumination, heart rate might drop slightly
        reading["activity_level"] = round(reading["activity_level"] * random.uniform(0.1, 0.25), 1)
        reading["feeding_frequency"] = round(reading["feeding_frequency"] * random.uniform(0.2, 0.4), 1)
        reading["rumination_time"] = round(reading["rumination_time"] * random.uniform(0.6, 0.8), 1)
        reading["heart_rate"] = round(reading["heart_rate"] * random.uniform(0.8, 0.95), 1)
        reason = f"Critical drop in activity level ({reading['activity_level']} steps/min) indicating extreme lethargy/injury"
        
    elif anomaly_type == "digestive":
        # Dramatic drop in rumination time and feeding frequency
        reading["rumination_time"] = round(reading["rumination_time"] * random.uniform(0.1, 0.3), 1)
        reading["feeding_frequency"] = round(reading["feeding_frequency"] * random.uniform(0.0, 0.2), 1)
        reading["activity_level"] = round(reading["activity_level"] * random.uniform(0.5, 0.8), 1)
        reason = f"Severe decrease in rumination ({reading['rumination_time']} mins/day) indicating possible bloat/acidosis"
        
    elif anomaly_type == "heat_stress":
        # Temperature elevated, heart rate elevated, activity drops slightly
        reading["temperature"] = round(reading["temperature"] + random.uniform(1.0, 1.8), 2)
        reading["heart_rate"] = round(reading["heart_rate"] + random.uniform(10.0, 20.0), 1)
        reading["activity_level"] = round(reading["activity_level"] * random.uniform(0.7, 0.9), 1)
        reason = f"Elevated temperature ({reading['temperature']}°C) and heart rate ({reading['heart_rate']} bpm) indicating heat stress"
    else:
        reason = "Normal vitals"
        
    return reading, reason
