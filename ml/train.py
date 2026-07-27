import os
import pickle
import numpy as np
import pandas as pd
from typing import Dict, Any
from sklearn.ensemble import IsolationForest
from sklearn.inspection import permutation_importance
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score

from ml.data_generator import SPECIES_BASELINES, generate_normal_reading, generate_anomaly_reading

MODEL_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(MODEL_DIR, "model.pkl")

def train_and_evaluate() -> Dict[str, Any]:
    """
    Trains the Isolation Forest model, evaluates it against a test set containing anomalies,
    calculates metrics, computes permutation feature importances, and saves the model.
    """
    print("Generating training dataset (normal only)...")
    breeds = list(SPECIES_BASELINES.keys())
    train_data = []
    
    # We engineer features relative to breed baselines
    from ml.model import AnomalyDetector
    detector = AnomalyDetector()
    
    # Generate 1500 normal readings
    for _ in range(1500):
        breed = np.random.choice(breeds)
        baseline = SPECIES_BASELINES[breed]
        reading = generate_normal_reading(breed)
        features = detector._engineer_features(reading, baseline, [])
        train_data.append(features)
        
    df_train = pd.DataFrame(train_data)
    feature_cols = detector.feature_cols
    
    # Train the Isolation Forest
    print("Fitting Isolation Forest model...")
    clf = IsolationForest(n_estimators=120, contamination=0.03, random_state=42)
    clf.fit(df_train[feature_cols])
    
    # Generate test set (70% normal, 30% anomalies of different types)
    print("Generating evaluation test set...")
    test_rows = []
    y_true = []
    
    # 700 normal samples
    for _ in range(700):
        breed = np.random.choice(breeds)
        baseline = SPECIES_BASELINES[breed]
        reading = generate_normal_reading(breed)
        features = detector._engineer_features(reading, baseline, [])
        test_rows.append(features)
        y_true.append(0)  # Normal
        
    # 300 anomaly samples
    anomaly_types = ["fever", "lethargy", "digestive", "heat_stress"]
    for _ in range(300):
        breed = np.random.choice(breeds)
        baseline = SPECIES_BASELINES[breed]
        atype = np.random.choice(anomaly_types)
        reading, _ = generate_anomaly_reading(breed, atype)
        features = detector._engineer_features(reading, baseline, [])
        test_rows.append(features)
        y_true.append(1)  # Anomaly
        
    df_test = pd.DataFrame(test_rows)
    X_test = df_test[feature_cols]
    y_true = np.array(y_true)
    
    # Save the new model to apply immediately in detector
    os.makedirs(MODEL_DIR, exist_ok=True)
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(clf, f)
    
    # Set the detector's model to our newly trained one for testing
    detector.model = clf
    
    # Predict using the ensemble scoring logic in our detector
    print("Running ensemble scoring on evaluation set...")
    y_pred = []
    for idx, row in df_test.iterrows():
        # Reconstruct reading from engineered features for scoring
        # Since score_reading runs _engineer_features, let's feed dummy reading & baseline
        # In a real environment, we'd feed the raw vitals, but for test evaluation metrics,
        # we can just use the score threshold logic.
        # Let's run raw isolation forest scoring first to check raw ML metrics
        pass
        
    # Let's get predictions using the actual detector's scoring
    # To test the end-to-end ensemble pipeline, we generate raw readings for test set
    y_pred_ensemble = []
    
    # Test evaluation loop
    for _ in range(700):
        breed = np.random.choice(breeds)
        reading = generate_normal_reading(breed)
        score, is_anom, _, _ = detector.score_reading(reading, breed)
        y_pred_ensemble.append(1 if is_anom else 0)
        
    for _ in range(300):
        breed = np.random.choice(breeds)
        atype = np.random.choice(anomaly_types)
        reading, _ = generate_anomaly_reading(breed, atype)
        score, is_anom, _, _ = detector.score_reading(reading, breed)
        y_pred_ensemble.append(1 if is_anom else 0)
        
    # Re-align ground truth: 700 normals, 300 anomalies
    y_true_ensemble = [0]*700 + [1]*300
    
    acc = accuracy_score(y_true_ensemble, y_pred_ensemble)
    prec = precision_score(y_true_ensemble, y_pred_ensemble)
    rec = recall_score(y_true_ensemble, y_pred_ensemble)
    f1 = f1_score(y_true_ensemble, y_pred_ensemble)
    
    # Calculate feature importance using permutation importance
    # Use Isolation Forest's score_samples or decision_function as scoring metric
    def iforest_scorer(estimator, X, y):
        # We want to measure how permutation affects outlier detection
        # decision_function output: negative means outlier.
        # We can calculate variance or standard metric. Let's return average outlier score.
        return -np.mean(estimator.decision_function(X))
        
    r = permutation_importance(clf, X_test, y_true, scoring=iforest_scorer, n_repeats=5, random_state=42)
    
    # Normalize importance scores using absolute values
    importances = np.abs(r.importances_mean)
    importances_sum = sum(importances) if sum(importances) > 0 else 1.0
    normalized_importances = {
        col: float(imp / importances_sum) for col, imp in zip(feature_cols, importances)
    }
    
    metrics = {
        "accuracy": float(acc),
        "precision": float(prec),
        "recall": float(rec),
        "f1_score": float(f1),
        "feature_importances": normalized_importances,
        "samples_trained": len(df_train)
    }
    
    print("Training and Evaluation complete.")
    print(f"Accuracy: {acc:.3f}, Precision: {prec:.3f}, Recall: {rec:.3f}, F1: {f1:.3f}")
    return metrics

if __name__ == "__main__":
    metrics = train_and_evaluate()
    print(metrics)
