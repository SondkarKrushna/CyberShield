/**
 * AlertPanel Component
 * Real-time alerts sidebar with severity-color-coded entries.
 */

import React from 'react';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default function AlertPanel({ alerts = [], title = 'Live Alerts' }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <span className="dot live"></span>
          {title}
          {alerts.length > 0 && (
            <span className="alert-badge CRITICAL" style={{ marginLeft: 8 }}>
              {alerts.length}
            </span>
          )}
        </div>
      </div>
      <div className="alert-list">
        {alerts.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: 32 }}>🛡️</span>
            <p>No alerts yet</p>
            <p style={{ fontSize: 11 }}>Run a simulation to generate alerts</p>
          </div>
        ) : (
          alerts.map((alert, i) => (
            <div key={alert.alertId || alert._id || i} className="alert-item">
              <div className={`alert-severity-bar ${alert.severity}`}></div>
              <div className="alert-content">
                <div className="alert-title">
                  {alert.message || `${alert.attack_type?.toUpperCase()} detected`}
                </div>
                <div className="alert-meta">
                  <span className={`alert-badge ${alert.severity}`}>
                    {alert.severity}
                  </span>
                  <span>{alert.sourceIp}</span>
                  <span>{timeAgo(alert.createdAt)}</span>
                  {alert.geo?.country && (
                    <span>📍 {alert.geo.country}</span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
