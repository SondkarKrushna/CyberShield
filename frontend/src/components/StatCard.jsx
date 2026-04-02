/**
 * StatCard Component
 * Displays a single statistic with icon, value, and label.
 */

import React from 'react';

const ICONS = {
  logs: '📊',
  alerts: '🚨',
  attacks: '⚔️',
  ips: '🌐',
  threat: '🛡️'
};

export default function StatCard({ label, value, icon, color = 'cyan', change }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        <div className={`stat-card-icon ${color}`}>
          {ICONS[icon] || '📈'}
        </div>
      </div>
      <div className={`stat-card-value ${color}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      {change && (
        <div className="stat-card-change">{change}</div>
      )}
    </div>
  );
}
