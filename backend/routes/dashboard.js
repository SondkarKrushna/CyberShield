/**
 * Dashboard Router
 * GET /api/dashboard/stats - Aggregated statistics for the dashboard
 */

const express = require('express');
const router = express.Router();
const Log = require('../models/Log');
const Alert = require('../models/Alert');

/**
 * GET /api/dashboard/stats
 * Returns aggregated dashboard stats including:
 * - Total logs, attacks, alerts
 * - Attack type distribution
 * - Severity distribution
 * - Top attacker IPs
 * - Attack trend (hourly for last 24h)
 * - Recent alerts
 */
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Run all aggregations in parallel
    const [
      totalLogs,
      totalAlerts,
      attackTypeDist,
      severityDist,
      topAttackers,
      attackTrend,
      recentAlerts,
      attacksLast24h,
      uniqueIPs
    ] = await Promise.all([
      // Total log count
      Log.countDocuments(),

      // Total alert count
      Alert.countDocuments(),

      // Attack type distribution
      Log.aggregate([
        { $match: { 'prediction.attack_type': { $ne: 'normal' } } },
        { $group: { _id: '$prediction.attack_type', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),

      // Severity distribution
      Alert.aggregate([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),

      // Top 10 attacker IPs
      Log.aggregate([
        { $match: { 'prediction.is_anomaly': true } },
        {
          $group: {
            _id: '$ip',
            count: { $sum: 1 },
            lastSeen: { $max: '$createdAt' },
            attacks: { $addToSet: '$prediction.attack_type' },
            maxSeverity: { $max: '$prediction.severity' },
            geo: { $first: '$geo' }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),

      // Attack trend (hourly for last 24 hours)
      Log.aggregate([
        { $match: { createdAt: { $gte: last24h }, 'prediction.attack_type': { $ne: 'normal' } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%dT%H:00:00', date: '$createdAt' }
            },
            attacks: { $sum: 1 },
            normal: {
              $sum: { $cond: [{ $eq: ['$prediction.attack_type', 'normal'] }, 1, 0] }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Recent 10 alerts
      Alert.find().sort({ createdAt: -1 }).limit(10),

      // Attacks in last 24h
      Log.countDocuments({
        createdAt: { $gte: last24h },
        'prediction.attack_type': { $ne: 'normal' }
      }),

      // Unique IPs
      Log.distinct('ip')
    ]);

    // Format attack trend with time labels
    const formattedTrend = attackTrend.map(item => ({
      time: item._id,
      attacks: item.attacks,
      label: new Date(item._id).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      })
    }));

    // Format attack type distribution
    const formattedAttackDist = attackTypeDist.map(item => ({
      name: item._id,
      value: item.count
    }));

    // Format severity distribution
    const formattedSeverityDist = severityDist.map(item => ({
      name: item._id,
      value: item.count
    }));

    // Format top attackers
    const formattedTopAttackers = topAttackers.map(item => ({
      ip: item._id,
      count: item.count,
      lastSeen: item.lastSeen,
      attacks: item.attacks,
      maxSeverity: item.maxSeverity,
      geo: item.geo
    }));

    res.json({
      overview: {
        totalLogs,
        totalAlerts,
        attacksLast24h,
        uniqueIPs: uniqueIPs.length,
        threatLevel: attacksLast24h > 50 ? 'CRITICAL' :
                     attacksLast24h > 20 ? 'HIGH' :
                     attacksLast24h > 5 ? 'MEDIUM' : 'LOW'
      },
      attackTypeDistribution: formattedAttackDist,
      severityDistribution: formattedSeverityDist,
      topAttackers: formattedTopAttackers,
      attackTrend: formattedTrend,
      recentAlerts
    });
  } catch (error) {
    console.error('[DashboardRoute] Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

module.exports = router;
