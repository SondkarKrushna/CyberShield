/**
 * AttackChart Component
 * Attack trend line chart and attack type distribution pie chart.
 */

import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const PIE_COLORS = {
  ddos: '#ef4444',
  brute_force: '#f97316',
  sql_injection: '#ff3366',
  port_scan: '#fbbf24',
  xss: '#a855f7',
  normal: '#4ade80'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#1a2342',
      border: '1px solid rgba(0, 240, 255, 0.3)',
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: 12,
      color: '#e2e8f0'
    }}>
      <p style={{ marginBottom: 4, color: '#94a3b8' }}>{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
};

export function AttackTrendChart({ data = [] }) {
  // Generate placeholder data if empty
  const chartData = data.length > 0 ? data : Array.from({ length: 12 }, (_, i) => ({
    label: `${(i + 1).toString().padStart(2, '0')}:00`,
    attacks: 0
  }));

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">📈 Attack Trend (24h)</div>
      </div>
      <div className="panel-body" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" />
            <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 11 }} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="attacks"
              stroke="#00f0ff"
              strokeWidth={2}
              dot={{ fill: '#00f0ff', r: 3 }}
              activeDot={{ r: 5, fill: '#00f0ff', stroke: '#0a0e1a', strokeWidth: 2 }}
              name="Attacks"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function AttackDistributionChart({ data = [] }) {
  const chartData = data.length > 0 ? data : [
    { name: 'No data', value: 1 }
  ];

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">🎯 Attack Distribution</div>
      </div>
      <div className="panel-body" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={3}
              dataKey="value"
              nameKey="name"
              label={({ name, percent }) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
              labelLine={{ stroke: '#64748b' }}
            >
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={PIE_COLORS[entry.name] || '#64748b'}
                  stroke="none"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
