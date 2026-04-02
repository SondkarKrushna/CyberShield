"""
Anomaly Detection Module
Uses Isolation Forest for detecting anomalous network log entries.
"""

import numpy as np
from sklearn.ensemble import IsolationForest
import joblib
import os


class AnomalyDetector:
    """
    Isolation Forest based anomaly detector for network traffic logs.
    
    The model learns normal traffic patterns and flags deviations
    as potential cyber attacks based on anomaly scores.
    """

    def __init__(self, contamination=0.15, n_estimators=200, random_state=42):
        """
        Initialize the anomaly detector.

        Args:
            contamination: Expected proportion of anomalies in training data.
            n_estimators: Number of trees in the isolation forest.
            random_state: Seed for reproducibility.
        """
        self.model = IsolationForest(
            contamination=contamination,
            n_estimators=n_estimators,
            random_state=random_state,
            max_samples='auto',
            max_features=1.0,
            bootstrap=False
        )
        self.is_trained = False

    def train(self, features: np.ndarray):
        """
        Train the Isolation Forest model on feature data.

        Args:
            features: 2D numpy array of shape (n_samples, n_features).
        """
        self.model.fit(features)
        self.is_trained = True
        print(f"[AnomalyDetector] Trained on {features.shape[0]} samples "
              f"with {features.shape[1]} features.")

    def predict(self, features: np.ndarray) -> dict:
        """
        Predict anomaly scores for given features.

        Args:
            features: 2D numpy array of shape (n_samples, n_features).

        Returns:
            Dictionary with 'anomaly_scores' (0-1 range, higher = more anomalous)
            and 'is_anomaly' boolean flags.
        """
        if not self.is_trained:
            raise RuntimeError("Model is not trained. Call train() first.")

        # Raw scores from Isolation Forest (negative = anomaly, positive = normal)
        raw_scores = self.model.decision_function(features)
        predictions = self.model.predict(features)

        # Normalize scores to 0-1 range (1 = most anomalous)
        # decision_function returns negative for anomalies
        min_score = raw_scores.min()
        max_score = raw_scores.max()
        if max_score - min_score > 0:
            normalized = 1 - (raw_scores - min_score) / (max_score - min_score)
        else:
            normalized = np.where(predictions == -1, 0.9, 0.1)

        return {
            'anomaly_scores': normalized.tolist(),
            'is_anomaly': (predictions == -1).tolist()
        }

    def save(self, filepath: str):
        """Save the trained model to disk."""
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump(self.model, filepath)
        print(f"[AnomalyDetector] Model saved to {filepath}")

    def load(self, filepath: str):
        """Load a trained model from disk."""
        self.model = joblib.load(filepath)
        self.is_trained = True
        print(f"[AnomalyDetector] Model loaded from {filepath}")
