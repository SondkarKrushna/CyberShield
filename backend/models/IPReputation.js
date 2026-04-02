/**
 * IP Reputation Cache Model
 * Caches IP reputation lookups to reduce external API calls.
 */

const mongoose = require('mongoose');

const ipReputationSchema = new mongoose.Schema({
  ip: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  abuseScore: {
    type: Number,
    default: 0
  },
  isWhitelisted: {
    type: Boolean,
    default: false
  },
  country: {
    type: String,
    default: 'Unknown'
  },
  isp: {
    type: String,
    default: 'Unknown'
  },
  totalReports: {
    type: Number,
    default: 0
  },
  lastReportedAt: {
    type: Date,
    default: null
  },
  // Cache expiry (default 24 hours)
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    index: { expires: 0 }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('IPReputation', ipReputationSchema);
