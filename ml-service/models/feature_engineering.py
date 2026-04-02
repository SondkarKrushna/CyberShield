"""
Feature Engineering Module
Converts raw JSON log data into ML features.
"""

import numpy as np
from collections import defaultdict
from datetime import datetime


# HTTP method encoding
METHOD_MAP = {
    'GET': 0, 'POST': 1, 'PUT': 2, 'DELETE': 3,
    'PATCH': 4, 'HEAD': 5, 'OPTIONS': 6
}


def extract_features(logs: list) -> np.ndarray:
    """
    Extract ML features from raw log entries.
    
    Each log entry should contain:
        - ip: source IP address
        - timestamp: ISO format timestamp
        - method: HTTP method
        - path: request path
        - status: HTTP status code
        - bytes: response bytes
        - userAgent: user agent string
        - responseTime: response time in ms (optional)
    
    Features produced per log entry:
        [0] request_rate        - estimated requests/sec for this IP
        [1] bytes_sent          - bytes in this request
        [2] error_rate          - ratio of error codes for this IP
        [3] unique_paths        - number of unique paths for this IP
        [4] avg_response_time   - response time for this request
        [5] port_variety        - estimated port variety (1 for HTTP logs)
        [6] payload_size        - estimated payload size
        [7] time_between_reqs   - estimated time between requests (ms)
    
    Args:
        logs: List of log dictionaries.
    
    Returns:
        2D numpy array of shape (n_logs, 8).
    """
    if not logs:
        return np.zeros((0, 8))
    
    # Group logs by IP for contextual features
    ip_logs = defaultdict(list)
    for log in logs:
        ip_logs[log.get('ip', 'unknown')].append(log)
    
    # Pre-compute per-IP statistics
    ip_stats = {}
    for ip, ip_log_list in ip_logs.items():
        statuses = [l.get('status', 200) for l in ip_log_list]
        error_count = sum(1 for s in statuses if s >= 400)
        paths = set(l.get('path', '/') for l in ip_log_list)
        
        # Estimate request rate from timestamps
        timestamps = []
        for l in ip_log_list:
            ts = l.get('timestamp', '')
            try:
                timestamps.append(datetime.fromisoformat(ts.replace('Z', '+00:00')))
            except (ValueError, AttributeError):
                pass
        
        if len(timestamps) >= 2:
            timestamps.sort()
            total_seconds = (timestamps[-1] - timestamps[0]).total_seconds()
            request_rate = len(ip_log_list) / max(total_seconds, 0.001)
            avg_interval = (total_seconds * 1000) / max(len(ip_log_list) - 1, 1)
        else:
            request_rate = len(ip_log_list)
            avg_interval = 1000
        
        ip_stats[ip] = {
            'request_rate': request_rate,
            'error_rate': error_count / max(len(ip_log_list), 1),
            'unique_paths': len(paths),
            'avg_interval': avg_interval
        }
    
    # Build feature matrix
    features = []
    for log in logs:
        ip = log.get('ip', 'unknown')
        stats = ip_stats.get(ip, {})
        
        bytes_sent = float(log.get('bytes', 0))
        response_time = float(log.get('responseTime', 200))
        status = int(log.get('status', 200))
        
        # Estimate payload size from bytes and user agent length
        ua = log.get('userAgent', '')
        payload_estimate = bytes_sent * 0.3 + len(ua) * 2
        
        features.append([
            stats.get('request_rate', 1.0),
            bytes_sent,
            stats.get('error_rate', 0.0),
            stats.get('unique_paths', 1),
            response_time,
            1,  # port_variety placeholder for HTTP logs
            payload_estimate,
            stats.get('avg_interval', 1000)
        ])
    
    return np.array(features, dtype=np.float64)
