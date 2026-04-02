/**
 * TopAttackers Component
 * Ranked list of top attacking IPs with geo info.
 */

import React from 'react';

export default function TopAttackers({ attackers = [] }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">🏴‍☠️ Top Attacker IPs</div>
      </div>
      <div className="attacker-list">
        {attackers.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: 28 }}>🔍</span>
            <p>No attackers detected</p>
          </div>
        ) : (
          attackers.map((attacker, i) => (
            <div key={attacker.ip || i} className="attacker-item">
              <div className="attacker-rank">
                {i + 1}
              </div>
              <div className="attacker-info">
                <div className="attacker-ip">{attacker.ip}</div>
                <div className="attacker-details">
                  {attacker.geo?.country && (
                    <span>📍 {attacker.geo.country}{attacker.geo.city ? `, ${attacker.geo.city}` : ''}</span>
                  )}
                  {attacker.attacks && (
                    <span>{attacker.attacks.join(', ')}</span>
                  )}
                </div>
              </div>
              <div className="attacker-count">
                {attacker.count}
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 400, marginLeft: 2 }}>
                  hits
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
