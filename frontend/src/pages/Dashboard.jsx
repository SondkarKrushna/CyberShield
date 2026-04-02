/**
 * Dashboard Page
 * Main dashboard combining all components with real-time data.
 */

import React, { useState, useEffect, useCallback } from 'react';
import StatCard from '../components/StatCard.jsx';
import AlertPanel from '../components/AlertPanel.jsx';
import { AttackTrendChart, AttackDistributionChart } from '../components/AttackChart.jsx';
import LogTable from '../components/LogTable.jsx';
import TopAttackers from '../components/TopAttackers.jsx';
import AttackerMap from '../components/AttackerMap.jsx';
import Toast from '../components/Toast.jsx';
import { getDashboardStats, getLogs, simulateAttack } from '../services/api.js';

export default function Dashboard({ socketAlerts, socketLogs, isConnected }) {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      const [statsRes, logsRes] = await Promise.all([
        getDashboardStats(),
        getLogs({ limit: 50 })
      ]);
      setStats(statsRes.data);
      setLogs(logsRes.data.logs || []);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Refresh when new socket data arrives
  useEffect(() => {
    if (socketAlerts.length > 0 || socketLogs.length > 0) {
      // Debounce refresh
      const timer = setTimeout(fetchData, 2000);
      return () => clearTimeout(timer);
    }
  }, [socketAlerts.length, socketLogs.length, fetchData]);

  // Handle simulation
  const handleSimulate = async (count, type) => {
    setSimulating(true);
    try {
      await simulateAttack(count, type);
      // Data will refresh via socket events + periodic fetch
      setTimeout(fetchData, 3000);
    } catch (err) {
      console.error('Simulation failed:', err);
    } finally {
      setSimulating(false);
    }
  };

  const overview = stats?.overview || {};
  const allAlerts = [
    ...socketAlerts,
    ...(stats?.recentAlerts || [])
  ].filter((a, i, arr) => i === arr.findIndex(b => (b.alertId || b._id) === (a.alertId || a._id)));

  return (
    <>
      {/* Toast notifications for real-time alerts */}
      <Toast alerts={socketAlerts} />

      {/* Header */}
      <div className="main-header">
        <div>
          <h1 className="main-title">Dashboard</h1>
          <p className="main-description">
            Real-time cyber attack monitoring and threat intelligence
          </p>
        </div>
        <div className="header-actions">
          <div className={`threat-level ${overview.threatLevel || 'LOW'}`}>
            🛡️ {overview.threatLevel || 'LOW'}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-primary"
              onClick={() => handleSimulate(15, 'mixed')}
              disabled={simulating}
            >
              {simulating ? '⏳ Simulating...' : '⚡ Simulate Attack'}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => handleSimulate(5, 'ddos')}
              disabled={simulating}
              title="Simulate DDoS"
            >
              💥 DDoS
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => handleSimulate(5, 'brute_force')}
              disabled={simulating}
              title="Simulate Brute Force"
            >
              🔑 Brute
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard data...</p>
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="stats-grid">
            <StatCard
              label="Total Logs"
              value={overview.totalLogs || 0}
              icon="logs"
              color="cyan"
              change="All time"
            />
            <StatCard
              label="Attacks (24h)"
              value={overview.attacksLast24h || 0}
              icon="attacks"
              color="red"
              change="Last 24 hours"
            />
            <StatCard
              label="Active Alerts"
              value={overview.totalAlerts || 0}
              icon="alerts"
              color="orange"
              change="Unresolved"
            />
            <StatCard
              label="Unique IPs"
              value={overview.uniqueIPs || 0}
              icon="ips"
              color="purple"
              change="Tracked sources"
            />
          </div>

          {/* Map + Alerts */}
          <div className="dashboard-grid">
            <AttackerMap
              attackers={stats?.topAttackers || []}
              alerts={allAlerts}
            />
            <AlertPanel
              alerts={allAlerts.slice(0, 20)}
              title="Live Alerts"
            />
          </div>

          {/* Charts */}
          <div className="dashboard-charts">
            <AttackTrendChart data={stats?.attackTrend || []} />
            <AttackDistributionChart data={stats?.attackTypeDistribution || []} />
          </div>

          {/* Top Attackers + Logs */}
          <div className="dashboard-grid">
            <LogTable logs={logs} realtimeLogs={socketLogs} />
            <TopAttackers attackers={stats?.topAttackers || []} />
          </div>
        </>
      )}
    </>
  );
}
