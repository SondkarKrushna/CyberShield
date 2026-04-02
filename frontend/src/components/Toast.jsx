/**
 * Toast Component
 * Toast notification system for real-time attack alerts.
 */

import React, { useState, useEffect, useCallback } from 'react';

const SEVERITY_ICONS = {
  LOW: '🟢',
  MEDIUM: '🟡',
  HIGH: '🟠',
  CRITICAL: '🔴'
};

// Sound notification (optional)
function playAlertSound(severity) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    // Different frequencies for different severities
    const freq = severity === 'CRITICAL' ? 880 :
                 severity === 'HIGH' ? 660 :
                 severity === 'MEDIUM' ? 440 : 330;

    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.value = 0.1;
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // Audio not available, silently fail
  }
}

export default function Toast({ alerts = [] }) {
  const [toasts, setToasts] = useState([]);

  // Track which alerts we've already shown
  const [shownIds] = useState(new Set());

  useEffect(() => {
    // Check for new alerts
    alerts.forEach((alert) => {
      const id = alert.alertId || alert._id;
      if (id && !shownIds.has(id)) {
        shownIds.add(id);

        const toast = {
          id: id + '-' + Date.now(),
          severity: alert.severity,
          title: `${alert.attack_type?.toUpperCase()} Attack`,
          message: `From ${alert.sourceIp} → ${alert.targetPath || '/'}`,
          timestamp: Date.now()
        };

        setToasts(prev => [toast, ...prev].slice(0, 5)); // Max 5 toasts

        // Play sound for HIGH/CRITICAL
        if (['HIGH', 'CRITICAL'].includes(alert.severity)) {
          playAlertSound(alert.severity);
        }

        // Auto-dismiss after 6 seconds
        setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== toast.id));
        }, 6000);
      }
    });
  }, [alerts, shownIds]);

  const dismissToast = useCallback((toastId) => {
    setToasts(prev => prev.filter(t => t.id !== toastId));
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.severity}`}>
          <span className="toast-icon">
            {SEVERITY_ICONS[toast.severity] || '⚠️'}
          </span>
          <div className="toast-body">
            <div className="toast-title">{toast.title}</div>
            <div className="toast-message">{toast.message}</div>
          </div>
          <button
            className="toast-close"
            onClick={() => dismissToast(toast.id)}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
