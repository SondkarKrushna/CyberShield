/**
 * Logs Router
 * POST /api/logs - Receive and analyze log entries
 * GET /api/logs  - Fetch recent logs with pagination
 */

const express = require('express');
const router = express.Router();
const Log = require('../models/Log');
const Alert = require('../models/Alert');
const { getPredictions } = require('../services/mlService');
const { isDuplicate, sendEmailAlert } = require('../services/notificationService');
const { getGeoLocation } = require('../services/geoService');
const { v4: uuidv4 } = require('uuid');

/**
 * POST /api/logs
 * Receive log entries, send to ML service, store results, and trigger alerts.
 */
router.post('/', async (req, res) => {
  try {
    let logs = req.body.logs || req.body;
    if (!Array.isArray(logs)) logs = [logs];

    if (logs.length === 0) {
      return res.status(400).json({ error: 'No log entries provided' });
    }

    // Get ML predictions
    const predictions = await getPredictions(logs);

    // Get Socket.IO instance
    const io = req.app.get('io');
    const threshold = parseFloat(process.env.ANOMALY_THRESHOLD || '0.6');

    const savedLogs = [];
    const newAlerts = [];

    for (let i = 0; i < logs.length; i++) {
      const log = logs[i];
      const prediction = predictions[i] || {
        anomaly_score: 0, is_anomaly: false,
        attack_type: 'normal', severity: 'LOW', confidence: 0
      };

      // Get geolocation for the IP
      const geo = getGeoLocation(log.ip);

      // Save log to database
      const savedLog = await Log.create({
        ip: log.ip,
        timestamp: log.timestamp || new Date(),
        method: log.method || 'GET',
        path: log.path || '/',
        status: log.status || 200,
        bytes: log.bytes || 0,
        userAgent: log.userAgent || '',
        responseTime: log.responseTime || 0,
        prediction,
        geo
      });
      savedLogs.push(savedLog);

      // Emit live log event via Socket.IO
      if (io) {
        io.emit('new-log', {
          _id: savedLog._id,
          ip: savedLog.ip,
          timestamp: savedLog.timestamp,
          method: savedLog.method,
          path: savedLog.path,
          status: savedLog.status,
          prediction: savedLog.prediction,
          geo: savedLog.geo
        });
      }

      // Check if alert should be triggered
      if (prediction.anomaly_score >= threshold && prediction.attack_type !== 'normal') {
        // Deduplication check
        if (!isDuplicate(log.ip, prediction.attack_type)) {
          const alert = await Alert.create({
            alertId: uuidv4(),
            attack_type: prediction.attack_type,
            severity: prediction.severity,
            sourceIp: log.ip,
            targetPath: log.path,
            anomaly_score: prediction.anomaly_score,
            confidence: prediction.confidence,
            message: `${prediction.attack_type.toUpperCase()} attack detected from ${log.ip}`,
            details: {
              method: log.method,
              status: log.status,
              userAgent: log.userAgent
            },
            geo
          });

          newAlerts.push(alert);

          // Emit real-time alert via Socket.IO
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

          // Send email for HIGH/CRITICAL severity
          if (['HIGH', 'CRITICAL'].includes(prediction.severity)) {
            const emailSent = await sendEmailAlert(alert);
            if (emailSent) {
              alert.emailSent = true;
              await alert.save();
            }
          }
        }
      }
    }

    res.status(201).json({
      message: `Processed ${savedLogs.length} logs, generated ${newAlerts.length} alerts`,
      logs: savedLogs.length,
      alerts: newAlerts.length,
      predictions: predictions
    });
  } catch (error) {
    console.error('[LogsRoute] Error processing logs:', error);
    res.status(500).json({ error: 'Failed to process logs' });
  }
});

/**
 * GET /api/logs
 * Fetch recent logs with optional pagination and filtering.
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.attack_type) filter['prediction.attack_type'] = req.query.attack_type;
    if (req.query.severity) filter['prediction.severity'] = req.query.severity;
    if (req.query.ip) filter.ip = req.query.ip;

    const [logs, total] = await Promise.all([
      Log.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Log.countDocuments(filter)
    ]);

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('[LogsRoute] Error fetching logs:', error);
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

module.exports = router;
