"""
Training Script for ML Models
Generates synthetic cyber attack data and trains both the
Isolation Forest anomaly detector and Random Forest classifier.
"""

import numpy as np
import pandas as pd
import os
import json
from models.anomaly_detector import AnomalyDetector
from models.attack_classifier import AttackClassifier, ATTACK_TYPES


def generate_synthetic_data(n_samples=5000):
    """
    Generate synthetic network log data for training.
    
    Features:
        - request_rate: requests per second from an IP
        - bytes_sent: average bytes per request
        - error_rate: ratio of error responses (4xx/5xx)
        - unique_paths: number of unique paths accessed
        - avg_response_time: average response time in ms
        - port_variety: number of unique ports accessed
        - payload_size: average payload size
        - time_between_requests: avg time between consecutive requests (ms)
    """
    np.random.seed(42)
    
    data = []
    labels = []
    
    # ── Normal traffic ──
    n_normal = int(n_samples * 0.5)
    for _ in range(n_normal):
        data.append([
            np.random.uniform(0.1, 5),         # request_rate
            np.random.uniform(200, 5000),       # bytes_sent
            np.random.uniform(0, 0.05),         # error_rate
            np.random.randint(1, 20),           # unique_paths
            np.random.uniform(50, 500),         # avg_response_time
            np.random.randint(1, 3),            # port_variety
            np.random.uniform(100, 2000),       # payload_size
            np.random.uniform(500, 10000),      # time_between_requests
        ])
        labels.append('normal')
    
    # ── DDoS attack ──
    n_ddos = int(n_samples * 0.12)
    for _ in range(n_ddos):
        data.append([
            np.random.uniform(50, 500),         # very high request rate
            np.random.uniform(50, 200),          # small packets
            np.random.uniform(0.3, 0.9),         # high error rate
            np.random.randint(1, 3),             # few unique paths
            np.random.uniform(1000, 30000),      # high response time
            np.random.randint(1, 2),             # single port
            np.random.uniform(50, 300),          # small payload
            np.random.uniform(1, 50),            # very fast requests
        ])
        labels.append('ddos')
    
    # ── Brute force ──
    n_brute = int(n_samples * 0.1)
    for _ in range(n_brute):
        data.append([
            np.random.uniform(10, 50),           # moderate-high request rate
            np.random.uniform(100, 500),         # small bytes
            np.random.uniform(0.6, 0.95),        # very high error rate (failed logins)
            np.random.randint(1, 2),             # single path (login page)
            np.random.uniform(100, 300),         # normal response time
            np.random.randint(1, 2),             # single port
            np.random.uniform(50, 200),          # small payload
            np.random.uniform(50, 500),          # moderate timing
        ])
        labels.append('brute_force')
    
    # ── SQL injection ──
    n_sqli = int(n_samples * 0.1)
    for _ in range(n_sqli):
        data.append([
            np.random.uniform(0.5, 5),           # normal request rate
            np.random.uniform(500, 10000),       # larger bytes (data exfil)
            np.random.uniform(0.1, 0.5),         # moderate error rate
            np.random.randint(3, 30),            # many paths probed
            np.random.uniform(200, 2000),        # varied response time
            np.random.randint(1, 2),             # single port
            np.random.uniform(500, 5000),        # large payloads (injected SQL)
            np.random.uniform(1000, 5000),       # moderate timing
        ])
        labels.append('sql_injection')
    
    # ── Port scan ──
    n_scan = int(n_samples * 0.1)
    for _ in range(n_scan):
        data.append([
            np.random.uniform(20, 100),          # high request rate
            np.random.uniform(40, 100),          # tiny bytes
            np.random.uniform(0.7, 1.0),         # very high error rate
            np.random.randint(1, 5),             # few paths
            np.random.uniform(10, 100),          # very fast response
            np.random.randint(10, 100),          # many ports!
            np.random.uniform(20, 80),           # minimal payload
            np.random.uniform(10, 100),          # very fast
        ])
        labels.append('port_scan')
    
    # ── XSS ──
    n_xss = int(n_samples * 0.08)
    for _ in range(n_xss):
        data.append([
            np.random.uniform(1, 10),            # low-moderate rate
            np.random.uniform(1000, 8000),       # larger bytes
            np.random.uniform(0.05, 0.3),        # some errors
            np.random.randint(5, 40),            # many paths probed
            np.random.uniform(100, 800),         # normal response
            np.random.randint(1, 3),             # few ports
            np.random.uniform(1000, 8000),       # large payload (scripts)
            np.random.uniform(500, 5000),        # moderate timing
        ])
        labels.append('xss')
    
    features = np.array(data)
    labels = np.array(labels)
    
    # Shuffle data
    indices = np.random.permutation(len(features))
    features = features[indices]
    labels = labels[indices]
    
    return features, labels


def main():
    """Train and save both ML models."""
    print("=" * 60)
    print("  Cyber Attack ML Model Training")
    print("=" * 60)
    
    # Generate training data
    print("\n[1/4] Generating synthetic training data...")
    features, labels = generate_synthetic_data(n_samples=5000)
    print(f"  Generated {len(features)} samples across {len(set(labels))} classes")
    for label in ATTACK_TYPES:
        count = np.sum(labels == label)
        if count > 0:
            print(f"    - {label}: {count} samples")
    
    # Train anomaly detector
    print("\n[2/4] Training Isolation Forest anomaly detector...")
    anomaly_detector = AnomalyDetector(contamination=0.15, n_estimators=200)
    anomaly_detector.train(features)
    
    # Train attack classifier
    print("\n[3/4] Training Random Forest attack classifier...")
    classifier = AttackClassifier(n_estimators=150)
    classifier.train(features, labels)
    
    # Save models
    print("\n[4/4] Saving models...")
    save_dir = os.path.join(os.path.dirname(__file__), 'saved_models')
    os.makedirs(save_dir, exist_ok=True)
    
    anomaly_detector.save(os.path.join(save_dir, 'anomaly_detector.pkl'))
    classifier.save(
        os.path.join(save_dir, 'attack_classifier.pkl'),
        os.path.join(save_dir, 'label_encoder.pkl')
    )
    
    # Quick validation
    print("\n" + "=" * 60)
    print("  Validation")
    print("=" * 60)
    test_sample = features[:5]
    anomaly_result = anomaly_detector.predict(test_sample)
    classify_result = classifier.predict(test_sample)
    
    for i in range(5):
        print(f"\n  Sample {i + 1} (actual: {labels[i]}):")
        print(f"    Anomaly Score: {anomaly_result['anomaly_scores'][i]:.4f}")
        print(f"    Is Anomaly:    {anomaly_result['is_anomaly'][i]}")
        print(f"    Attack Type:   {classify_result['attack_types'][i]}")
        print(f"    Severity:      {classify_result['severities'][i]}")
        print(f"    Confidence:    {classify_result['confidences'][i]:.4f}")
    
    print("\n✅ Training complete! Models saved to ./saved_models/")


if __name__ == '__main__':
    main()
