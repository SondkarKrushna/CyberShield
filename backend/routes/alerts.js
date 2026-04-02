/**
 * Alerts Router
 * POST /api/alert  - Create a manual alert
 * GET /api/alerts  - Fetch alert history
 * PATCH /api/alerts/:id/acknowledge - Acknowledge an alert
 */

const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');
const { v4: uuidv4 } = require('uuid');

/**
 * POST /api/alert
 * Create a manual alert.
 */
router.post('/', async (req, res) => {
  try {
    const { attack_type, severity, sourceIp, targetPath, anomaly_score, message } = req.body;

    if (!attack_type || !severity || !sourceIp) {
      return res.status(400).json({
        error: 'Missing required fields: attack_type, severity, sourceIp'
      });
    }

    const alert = await Alert.create({
      alertId: uuidv4(),
      attack_type,
      severity,
      sourceIp,
      targetPath: targetPath || '/',
      anomaly_score: anomaly_score || 0.8,
      message: message || `Manual alert: ${attack_type} from ${sourceIp}`,
      details: { manual: true }
    });

    // Emit via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.emit('attack-alert', {
        _id: alert._id,
        alertId: alert.alertId,
        attack_type: alert.attack_type,
        severity: alert.severity,
        sourceIp: alert.sourceIp,
        targetPath: alert.targetPath,
        anomaly_score: alert.anomaly_score,
        message: alert.message,
        geo: alert.geo,
        createdAt: alert.createdAt
      });
    }

    res.status(201).json({ alert });
  } catch (error) {
    console.error('[AlertsRoute] Error creating alert:', error);
    res.status(500).json({ error: 'Failed to create alert' });
  }
});

/**
 * GET /api/alerts
 * Fetch alert history with pagination and filtering.
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.attack_type) filter.attack_type = req.query.attack_type;
    if (req.query.acknowledged !== undefined) {
      filter.acknowledged = req.query.acknowledged === 'true';
    }

    const [alerts, total] = await Promise.all([
      Alert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Alert.countDocuments(filter)
    ]);

    res.json({
      alerts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('[AlertsRoute] Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

/**
 * PATCH /api/alerts/:id/acknowledge
 * Mark an alert as acknowledged.
 */
router.patch('/:id/acknowledge', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { acknowledged: true, acknowledgedAt: new Date() },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ alert });
  } catch (error) {
    console.error('[AlertsRoute] Error acknowledging alert:', error);
    res.status(500).json({ error: 'Failed to acknowledge alert' });
  }
});

module.exports = router;
