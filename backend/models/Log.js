/**
 * Log Model
 * Stores network log entries with their ML prediction results.
 */

const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  // Raw log data
  ip: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  method: {
    type: String,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
    default: 'GET'
  },
  path: {
    type: String,
    required: true
  },
  status: {
    type: Number,
    required: true
  },
  bytes: {
    type: Number,
    default: 0
  },
  userAgent: {
    type: String,
    default: ''
  },
  responseTime: {
    type: Number,
    default: 0
  },

  // ML prediction results
  prediction: {
    anomaly_score: { type: Number, default: 0 },
    is_anomaly: { type: Boolean, default: false },
    attack_type: {
      type: String,
      enum: ['normal', 'ddos', 'brute_force', 'sql_injection', 'port_scan', 'xss'],
      default: 'normal'
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'LOW'
    },
    confidence: { type: Number, default: 0 }
  },

  // Geolocation (populated on ingestion)
  geo: {
    country: String,
    city: String,
    lat: Number,
    lon: Number
  }
}, {
  timestamps: true
});

// Index for dashboard queries
logSchema.index({ 'prediction.attack_type': 1 });
logSchema.index({ 'prediction.severity': 1 });
logSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Log', logSchema);
