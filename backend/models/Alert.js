/**
 * Alert Model
 * Stores security alerts generated from ML predictions.
 */

const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  // Alert identification
  alertId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  // Attack details
  attack_type: {
    type: String,
    enum: ['ddos', 'brute_force', 'sql_injection', 'port_scan', 'xss', 'unknown'],
    required: true
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    required: true,
    index: true
  },

  // Source information
  sourceIp: {
    type: String,
    required: true,
    index: true
  },
  targetPath: {
    type: String,
    default: '/'
  },

  // Scores
  anomaly_score: {
    type: Number,
    required: true
  },
  confidence: {
    type: Number,
    default: 0
  },

  // Alert metadata
  message: {
    type: String,
    required: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // Geolocation
  geo: {
    country: String,
    city: String,
    lat: Number,
    lon: Number
  },

  // Status tracking
  acknowledged: {
    type: Boolean,
    default: false
  },
  acknowledgedAt: {
    type: Date,
    default: null
  },

  // Email notification sent
  emailSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for recent alerts
alertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
