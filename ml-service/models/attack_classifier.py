"""
Attack Classification Module
Uses Random Forest to classify the type of cyber attack.
"""

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib
import os


# Supported attack type labels
ATTACK_TYPES = ['normal', 'ddos', 'brute_force', 'sql_injection', 'port_scan', 'xss']

# Severity mapping for each attack type
SEVERITY_MAP = {
    'normal': 'LOW',
    'ddos': 'HIGH',
    'brute_force': 'HIGH',
    'sql_injection': 'CRITICAL',
    'port_scan': 'MEDIUM',
    'xss': 'MEDIUM'
}


class AttackClassifier:
    """
    Random Forest classifier for categorizing network attacks.
    
    Classifies log entries into attack categories: normal, ddos,
    brute_force, sql_injection, port_scan, xss.
    """

    def __init__(self, n_estimators=150, random_state=42):
        """
        Initialize the attack classifier.

        Args:
            n_estimators: Number of trees in the random forest.
            random_state: Seed for reproducibility.
        """
        self.model = RandomForestClassifier(
            n_estimators=n_estimators,
            random_state=random_state,
            max_depth=20,
            min_samples_split=5,
            min_samples_leaf=2,
            class_weight='balanced'
        )
        self.label_encoder = LabelEncoder()
        self.label_encoder.fit(ATTACK_TYPES)
        self.is_trained = False

    def train(self, features: np.ndarray, labels: np.ndarray):
        """
        Train the Random Forest classifier.

        Args:
            features: 2D numpy array of shape (n_samples, n_features).
            labels: 1D array of string labels from ATTACK_TYPES.
        """
        encoded_labels = self.label_encoder.transform(labels)
        self.model.fit(features, encoded_labels)
        self.is_trained = True
        print(f"[AttackClassifier] Trained on {features.shape[0]} samples "
              f"with {len(ATTACK_TYPES)} classes.")

    def predict(self, features: np.ndarray) -> dict:
        """
        Predict attack types for given features.

        Args:
            features: 2D numpy array of shape (n_samples, n_features).

        Returns:
            Dictionary with 'attack_types', 'severities', and 'confidences'.
        """
        if not self.is_trained:
            raise RuntimeError("Model is not trained. Call train() first.")

        predictions = self.model.predict(features)
        probabilities = self.model.predict_proba(features)

        attack_types = self.label_encoder.inverse_transform(predictions).tolist()
        confidences = [float(np.max(prob)) for prob in probabilities]
        severities = [SEVERITY_MAP.get(at, 'MEDIUM') for at in attack_types]

        return {
            'attack_types': attack_types,
            'severities': severities,
            'confidences': confidences
        }

    def save(self, model_path: str, encoder_path: str):
        """Save the trained model and label encoder to disk."""
        os.makedirs(os.path.dirname(model_path), exist_ok=True)
        joblib.dump(self.model, model_path)
        joblib.dump(self.label_encoder, encoder_path)
        print(f"[AttackClassifier] Model saved to {model_path}")

    def load(self, model_path: str, encoder_path: str):
        """Load a trained model and label encoder from disk."""
        self.model = joblib.load(model_path)
        self.label_encoder = joblib.load(encoder_path)
        self.is_trained = True
        print(f"[AttackClassifier] Model loaded from {model_path}")
