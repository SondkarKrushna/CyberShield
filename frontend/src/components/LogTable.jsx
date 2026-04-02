/**
 * LogTable Component
 * Live-updating log table with method badges and attack type indicators.
 */

import React, { useState, useEffect } from 'react';

function getStatusClass(status) {
  if (status < 300) return 'success';
  if (status < 400) return 'redirect';
  if (status < 500) return 'client-error';
  return 'server-error';
}

function formatTime(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  });
}

function truncatePath(path, maxLen = 35) {
  if (!path) return '/';
  return path.length > maxLen ? path.substring(0, maxLen) + '…' : path;
}

export default function LogTable({ logs = [], realtimeLogs = [] }) {
  const [displayLogs, setDisplayLogs] = useState([]);

  useEffect(() => {
    // Merge real-time logs with fetched logs, removing duplicates
    const merged = [...realtimeLogs, ...logs];
    const seen = new Set();
    const unique = merged.filter(log => {
      const key = log._id || `${log.ip}-${log.timestamp}-${log.path}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setDisplayLogs(unique.slice(0, 100));
  }, [logs, realtimeLogs]);

  return (
    <div className="panel dashboard-full">
      <div className="panel-header">
        <div className="panel-title">
          <span className="dot live"></span>
          Live Logs
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>
            ({displayLogs.length} entries)
          </span>
        </div>
      </div>
      <div className="log-table-wrapper">
        <table className="log-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>IP Address</th>
              <th>Method</th>
              <th>Path</th>
              <th>Status</th>
              <th>Bytes</th>
              <th>Attack Type</th>
              <th>Severity</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {displayLogs.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  No logs yet. Run a simulation to generate log data.
                </td>
              </tr>
            ) : (
              displayLogs.map((log, i) => {
                const pred = log.prediction || {};
                const isNew = realtimeLogs.some(rl => rl._id === log._id);
                return (
                  <tr
                    key={log._id || i}
                    className={`${pred.is_anomaly ? 'anomaly' : ''} ${isNew ? 'new-entry' : ''}`}
                  >
                    <td>{formatTime(log.timestamp || log.createdAt)}</td>
                    <td style={{ fontWeight: pred.is_anomaly ? 600 : 400 }}>{log.ip}</td>
                    <td>
                      <span className={`method-badge ${log.method}`}>
                        {log.method}
                      </span>
                    </td>
                    <td title={log.path}>{truncatePath(log.path)}</td>
                    <td>
                      <span className={`status-code ${getStatusClass(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td>{log.bytes?.toLocaleString() || 0}</td>
                    <td>
                      <span className={`attack-type-badge ${pred.attack_type || 'normal'}`}>
                        {pred.attack_type || 'normal'}
                      </span>
                    </td>
                    <td>
                      <span className={`alert-badge ${pred.severity || 'LOW'}`}>
                        {pred.severity || 'LOW'}
                      </span>
                    </td>
                    <td style={{
                      color: pred.anomaly_score > 0.7 ? 'var(--red)' :
                             pred.anomaly_score > 0.4 ? 'var(--orange)' : 'var(--green)',
                      fontWeight: 600
                    }}>
                      {pred.anomaly_score ? (pred.anomaly_score * 100).toFixed(0) + '%' : '0%'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
