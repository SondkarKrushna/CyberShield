/**
 * AttackerMap Component
 * World map visualization showing attacker geolocation markers.
 * Uses react-simple-maps for SVG map rendering.
 */

import React, { useState, useMemo } from 'react';
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup
} from 'react-simple-maps';

const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const SEVERITY_COLORS = {
  LOW: '#4ade80',
  MEDIUM: '#fbbf24',
  HIGH: '#f97316',
  CRITICAL: '#ef4444'
};

export default function AttackerMap({ attackers = [], alerts = [] }) {
  const [tooltip, setTooltip] = useState(null);

  // Build markers from attackers & alerts
  const markers = useMemo(() => {
    const markerMap = new Map();

    // From top attackers
    attackers.forEach(a => {
      if (a.geo?.lat && a.geo?.lon) {
        const key = `${a.geo.lat},${a.geo.lon}`;
        if (!markerMap.has(key)) {
          markerMap.set(key, {
            coordinates: [a.geo.lon, a.geo.lat],
            ip: a.ip,
            count: a.count,
            country: a.geo.country,
            city: a.geo.city,
            severity: a.maxSeverity || 'MEDIUM',
            attacks: a.attacks || []
          });
        }
      }
    });

    // From recent alerts
    alerts.forEach(a => {
      if (a.geo?.lat && a.geo?.lon) {
        const key = `${a.geo.lat},${a.geo.lon}`;
        if (!markerMap.has(key)) {
          markerMap.set(key, {
            coordinates: [a.geo.lon, a.geo.lat],
            ip: a.sourceIp,
            count: 1,
            country: a.geo.country,
            city: a.geo.city,
            severity: a.severity || 'MEDIUM',
            attacks: [a.attack_type]
          });
        }
      }
    });

    return Array.from(markerMap.values());
  }, [attackers, alerts]);

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">🗺️ Threat Map</div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {markers.length} locations
        </span>
      </div>
      <div className="map-container">
        <ComposableMap
          projectionConfig={{
            scale: 140,
            center: [10, 20]
          }}
          style={{ width: '100%', height: '100%' }}
        >
          <ZoomableGroup>
            <Geographies geography={GEO_URL}>
              {({ geographies }) =>
                geographies.map((geo) => (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill="#1a2342"
                    stroke="#2a3562"
                    strokeWidth={0.5}
                    style={{
                      default: { outline: 'none' },
                      hover: { fill: '#253060', outline: 'none' },
                      pressed: { outline: 'none' }
                    }}
                  />
                ))
              }
            </Geographies>

            {markers.map((marker, i) => (
              <Marker
                key={i}
                coordinates={marker.coordinates}
                onMouseEnter={() => setTooltip(marker)}
                onMouseLeave={() => setTooltip(null)}
              >
                {/* Pulse ring */}
                <circle
                  r={8 + Math.min(marker.count, 20)}
                  fill={SEVERITY_COLORS[marker.severity] || '#fbbf24'}
                  fillOpacity={0.15}
                >
                  <animate
                    attributeName="r"
                    from={8}
                    to={8 + Math.min(marker.count, 20)}
                    dur="2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="fill-opacity"
                    from={0.3}
                    to={0}
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </circle>
                {/* Marker dot */}
                <circle
                  r={4}
                  fill={SEVERITY_COLORS[marker.severity] || '#fbbf24'}
                  stroke="#0a0e1a"
                  strokeWidth={1}
                  className="map-marker"
                />
              </Marker>
            ))}
          </ZoomableGroup>
        </ComposableMap>

        {tooltip && (
          <div
            className="map-tooltip"
            style={{ top: 16, right: 16 }}
          >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              📍 {tooltip.city || 'Unknown'}, {tooltip.country || 'Unknown'}
            </div>
            <div>IP: {tooltip.ip}</div>
            <div>Attacks: {tooltip.count}</div>
            <div>Types: {tooltip.attacks?.join(', ') || '-'}</div>
            <div style={{ color: SEVERITY_COLORS[tooltip.severity] }}>
              Severity: {tooltip.severity}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
