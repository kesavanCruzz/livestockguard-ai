import os
import pickle
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple
from sklearn.ensemble import IsolationForest

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")

# Default thresholds (can be updated dynamically from db settings)
DEFAULT_THRESHOLDS = {
    "max_temp": 39.6,
    "min_temp": 37.5,
    "max_hr": 95.0,
    "min_hr": 45.0,
    "min_activity": 30.0,
    "min_rumination": 250.0,
    "min_feeding": 2.5
}

class AnomalyDetector:
    def __init__(self):
        self.model = None
        self.feature_cols = [
            "temp_dev", 
            "hr_dev", 
            "activity_dev_pct", 
            "rumination_dev_pct", 
            "feeding_dev_pct"
        ]
        self.load_model()
        
    def load_model(self):
        """Loads the pre-trained Isolation Forest model, or trains one if it doesn't exist."""
        if os.path.exists(MODEL_PATH):
            try:
                with open(MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                return
            except Exception as e:
                print(f"Error loading model.pkl: {e}. Retraining...")
        
        self.train_and_save_fallback()

    def train_and_save_fallback(self):
        """Generates synthetic normal data and trains the Isolation Forest."""
        print("Training baseline Isolation Forest model...")
        from ml.data_generator import SPECIES_BASELINES, generate_normal_reading
        
        # Generate normal data points
        data = []
        breeds = list(SPECIES_BASELINES.keys())
        for _ in range(1000):
            breed = np.random.choice(breeds)
            baseline = SPECIES_BASELINES[breed]
            reading = generate_normal_reading(breed)
            
            # Engineer features relative to breed baseline
            features = self._engineer_features(reading, baseline, [])
            data.append(features)
            
        df = pd.DataFrame(data)
        # Train Isolation Forest with moderate contamination
        self.model = IsolationForest(n_estimators=100, contamination=0.03, random_state=42)
        self.model.fit(df[self.feature_cols])
        
        os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
        with open(MODEL_PATH, "wb") as f:
            pickle.dump(self.model, f)
        print(f"Model trained and saved to {MODEL_PATH}")

    def _engineer_features(self, reading: Dict[str, float], baseline: Dict[str, float], history: List[Dict[str, float]]) -> Dict[str, float]:
        """Engineers deviation-based features for the ML model."""
        # Calculate deviation from breed baseline
        temp_dev = reading["temperature"] - baseline["temp_mean"]
        hr_dev = reading["heart_rate"] - baseline["hr_mean"]
        
        # Use history if available to calculate recent rolling average, else fallback to breed baseline
        if history and len(history) >= 3:
            hist_activity = [h["activity_level"] for h in history[-6:]]
            hist_rumination = [h["rumination_time"] for h in history[-6:]]
            hist_feeding = [h["feeding_frequency"] for h in history[-6:]]
            
            avg_activity = np.mean(hist_activity)
            avg_rumination = np.mean(hist_rumination)
            avg_feeding = np.mean(hist_feeding)
        else:
            avg_activity = baseline["activity_mean"]
            avg_rumination = baseline["rumination_mean"]
            avg_feeding = baseline["feeding_mean"]
            
        # Percentage changes (negative values indicate drops, which are typically bad)
        activity_dev_pct = (reading["activity_level"] - avg_activity) / max(1.0, avg_activity)
        rumination_dev_pct = (reading["rumination_time"] - avg_rumination) / max(1.0, avg_rumination)
        feeding_dev_pct = (reading["feeding_frequency"] - avg_feeding) / max(1.0, avg_feeding)
        
        return {
            "temp_dev": float(temp_dev),
            "hr_dev": float(hr_dev),
            "activity_dev_pct": float(activity_dev_pct),
            "rumination_dev_pct": float(rumination_dev_pct),
            "feeding_dev_pct": float(feeding_dev_pct)
        }

    def score_reading(self, reading: Dict[str, float], breed: str, history: List[Dict[str, float]] = None, custom_thresholds: Dict[str, float] = None) -> Tuple[float, bool, str, str]:
        """
        Runs the ML model and rules engine on a sensor reading.
        Returns: (anomaly_score, is_anomaly, severity, reason)
        """
        from ml.data_generator import SPECIES_BASELINES
        baseline = SPECIES_BASELINES.get(breed, SPECIES_BASELINES["Holstein Cow"])
        thresholds = custom_thresholds or DEFAULT_THRESHOLDS
        
        # 1. Feature engineering
        features = self._engineer_features(reading, baseline, history or [])
        features_df = pd.DataFrame([features])[self.feature_cols]
        
        # 2. Run Isolation Forest ML prediction
        # decision_function returns value where lower means more anomalous (normally in [-0.5, 0.5])
        ml_score_raw = self.model.decision_function(features_df)[0]
        # Normalize raw ML score: normal readings map to 0-30, anomalous map to 30-80
        # Normal decision_function output is > 0. Outliers are < 0.
        ml_score = float(1.0 / (1.0 + np.exp(10 * ml_score_raw))) * 100.0
        
        # 3. Rule-based assessment (Knowledge representation)
        reasons = []
        rule_score_boost = 0.0
        alert_category = "Health"
        
        # High Temperature check
        if reading["temperature"] > thresholds["max_temp"]:
            rule_score_boost += 35.0
            reasons.append(f"Fever detected: high temp ({reading['temperature']}°C)")
            alert_category = "Fever"
        elif reading["temperature"] < thresholds["min_temp"]:
            rule_score_boost += 25.0
            reasons.append(f"Hypothermia detected: low temp ({reading['temperature']}°C)")
            alert_category = "Fever"
            
        # Heart Rate check
        if reading["heart_rate"] > thresholds["max_hr"]:
            rule_score_boost += 25.0
            reasons.append(f"Tachycardia detected: elevated HR ({reading['heart_rate']} bpm)")
            if alert_category == "Health":
                alert_category = "HeartRate"
        elif reading["heart_rate"] < thresholds["min_hr"]:
            rule_score_boost += 20.0
            reasons.append(f"Bradycardia detected: low HR ({reading['heart_rate']} bpm)")
            if alert_category == "Health":
                alert_category = "HeartRate"
                
        # Activity check
        if reading["activity_level"] < thresholds["min_activity"]:
            rule_score_boost += 25.0
            reasons.append(f"Lethargy detected: low activity ({reading['activity_level']} steps/min)")
            if alert_category == "Health":
                alert_category = "Lethargy"
                
        # Rumination check
        if reading["rumination_time"] < thresholds["min_rumination"]:
            rule_score_boost += 30.0
            reasons.append(f"Digestive issue: low rumination ({reading['rumination_time']} mins/day)")
            alert_category = "Digestive"
            
        # Feeding check
        if reading["feeding_frequency"] < thresholds["min_feeding"]:
            rule_score_boost += 15.0
            reasons.append(f"Appetite loss: low feeding ({reading['feeding_frequency']} times/day)")
            
        # 4. Ensemble Combination
        # Combine ML score and rule violations
        final_score = min(100.0, ml_score + rule_score_boost)
        
        # Classification thresholds
        is_anomaly = final_score >= 50.0
        
        if final_score >= 75.0:
            severity = "high"
        elif final_score >= 50.0:
            severity = "medium"
        elif final_score >= 30.0:
            severity = "low"
        else:
            severity = "low" # default
            
        reason = "; ".join(reasons) if reasons else "Vitals within normal variance"
        if not is_anomaly and final_score >= 30.0:
            # Mild statistical flags
            reason = "Mild deviation in normal baseline behavior"
            
        return round(final_score, 1), is_anomaly, severity, reason

# Singleton instance
detector = AnomalyDetector()
