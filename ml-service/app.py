"""
Flask REST API for Cyber Attack ML Service
Exposes a /predict endpoint that accepts JSON log data and
returns anomaly detection and attack classification results.
"""

import os
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from models.anomaly_detector import AnomalyDetector
from models.attack_classifier import AttackClassifier, SEVERITY_MAP
from models.feature_engineering import extract_features


# ── Initialize Flask app ──
app = Flask(__name__)
CORS(app)

# ── Load trained models ──
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, 'saved_models')

anomaly_detector = AnomalyDetector()
attack_classifier = AttackClassifier()

try:
    anomaly_detector.load(os.path.join(MODEL_DIR, 'anomaly_detector.pkl'))
    attack_classifier.load(
        os.path.join(MODEL_DIR, 'attack_classifier.pkl'),
        os.path.join(MODEL_DIR, 'label_encoder.pkl')
    )
    print("✅ Models loaded successfully!")
except FileNotFoundError:
    print("⚠️  Models not found. Run 'python train.py' first to train models.")
    print("   API will return default predictions until models are trained.")


def get_severity_from_score(anomaly_score: float, base_severity: str) -> str:
    """
    Determine final severity based on anomaly score and attack type severity.
    Higher anomaly scores can escalate the severity level.
    """
    severity_levels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    base_index = severity_levels.index(base_severity)
    
    if anomaly_score > 0.9:
        return severity_levels[min(base_index + 1, 3)]
    elif anomaly_score > 0.7:
        return base_severity
    elif anomaly_score > 0.4:
        return severity_levels[max(base_index - 1, 0)]
    else:
        return 'LOW'


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'models_loaded': anomaly_detector.is_trained and attack_classifier.is_trained
    })


@app.route('/predict', methods=['POST'])
def predict():
    """
    Analyze log entries and return attack predictions.
    
    Request body:
        {
            "logs": [
                {
                    "ip": "192.168.1.1",
                    "timestamp": "2024-01-15T10:30:00Z",
                    "method": "GET",
                    "path": "/api/users",
                    "status": 200,
                    "bytes": 1500,
                    "userAgent": "Mozilla/5.0...",
                    "responseTime": 150
                }
            ]
        }
    
    Response:
        {
            "predictions": [
                {
                    "anomaly_score": 0.85,
                    "is_anomaly": true,
                    "attack_type": "ddos",
                    "severity": "HIGH",
                    "confidence": 0.92
                }
            ]
        }
    """
    try:
        data = request.get_json()
        
        if not data or 'logs' not in data:
            return jsonify({'error': 'Missing "logs" field in request body'}), 400
        
        logs = data['logs']
        
        if not isinstance(logs, list) or len(logs) == 0:
            return jsonify({'error': '"logs" must be a non-empty array'}), 400
        
        # Extract features from raw logs
        features = extract_features(logs)
        
        if not anomaly_detector.is_trained or not attack_classifier.is_trained:
            # Return default predictions if models aren't trained
            predictions = []
            for log in logs:
                predictions.append({
                    'anomaly_score': 0.1,
                    'is_anomaly': False,
                    'attack_type': 'normal',
                    'severity': 'LOW',
                    'confidence': 0.5
                })
            return jsonify({'predictions': predictions})
        
        # Run anomaly detection
        anomaly_results = anomaly_detector.predict(features)
        
        # Run attack classification
        classify_results = attack_classifier.predict(features)
        
        # Combine results
        predictions = []
        for i in range(len(logs)):
            anomaly_score = anomaly_results['anomaly_scores'][i]
            is_anomaly = anomaly_results['is_anomaly'][i]
            attack_type = classify_results['attack_types'][i]
            base_severity = classify_results['severities'][i]
            confidence = classify_results['confidences'][i]
            
            # If not anomalous, override to normal with low severity
            if not is_anomaly and anomaly_score < 0.4:
                attack_type = 'normal'
                base_severity = 'LOW'
            
            severity = get_severity_from_score(anomaly_score, base_severity)
            
            predictions.append({
                'anomaly_score': round(anomaly_score, 4),
                'is_anomaly': is_anomaly,
                'attack_type': attack_type,
                'severity': severity,
                'confidence': round(confidence, 4)
            })
        
        return jsonify({'predictions': predictions})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/model-info', methods=['GET'])
def model_info():
    """Return information about loaded models."""
    return jsonify({
        'anomaly_detector': {
            'type': 'Isolation Forest',
            'trained': anomaly_detector.is_trained
        },
        'attack_classifier': {
            'type': 'Random Forest',
            'trained': attack_classifier.is_trained,
            'classes': list(SEVERITY_MAP.keys())
        }
    })


if __name__ == '__main__':
    print("\n🚀 Starting Cyber Attack ML API on port 5000...")
    app.run(host='0.0.0.0', port=5000, debug=True)
