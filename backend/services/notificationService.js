/**
 * Notification Service
 * Handles email alerts and alert deduplication logic.
 */

const nodemailer = require('nodemailer');

// Create email transporter
let transporter = null;

function initializeTransporter() {
  const host = process.env.EMAIL_HOST;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (host && user && pass && user !== 'your-email@gmail.com') {
    transporter = nodemailer.createTransport({
      host: host,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: false,
      auth: { user, pass }
    });
    console.log('[NotificationService] Email transporter initialized');
  } else {
    console.log('[NotificationService] Email not configured — skipping email alerts');
  }
}

// ── Alert deduplication ──
// Track recent alerts to avoid duplicates (IP + attack_type combo)
const recentAlerts = new Map();
const DEDUP_WINDOW_MS = 60 * 1000; // 1 minute dedup window

/**
 * Check if an alert is a duplicate within the dedup window.
 * @param {string} ip - Source IP
 * @param {string} attackType - Type of attack
 * @returns {boolean} True if duplicate
 */
function isDuplicate(ip, attackType) {
  const key = `${ip}:${attackType}`;
  const lastTime = recentAlerts.get(key);

  if (lastTime && (Date.now() - lastTime) < DEDUP_WINDOW_MS) {
    return true;
  }

  recentAlerts.set(key, Date.now());
  return false;
}

/**
 * Clean up expired dedup entries periodically.
 */
setInterval(() => {
  const now = Date.now();
  for (const [key, time] of recentAlerts.entries()) {
    if (now - time > DEDUP_WINDOW_MS) {
      recentAlerts.delete(key);
    }
  }
}, 30000);

/**
 * Send an email alert for HIGH/CRITICAL severity attacks.
 * @param {Object} alert - Alert object
 */
async function sendEmailAlert(alert) {
  if (!transporter) return false;

  const severityColors = {
    LOW: '#4ade80',
    MEDIUM: '#fbbf24',
    HIGH: '#f97316',
    CRITICAL: '#ef4444'
  };

  const color = severityColors[alert.severity] || '#94a3b8';

  const htmlContent = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; background: #0f172a; padding: 24px; border-radius: 12px; max-width: 600px;">
      <div style="border-left: 4px solid ${color}; padding-left: 16px; margin-bottom: 20px;">
        <h2 style="color: ${color}; margin: 0;">🚨 Security Alert: ${alert.severity}</h2>
        <p style="color: #94a3b8; margin: 4px 0 0 0;">Cyber Attack Detected</p>
      </div>
      
      <table style="width: 100%; color: #e2e8f0; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 12px; color: #64748b;">Attack Type</td>
          <td style="padding: 8px 12px; font-weight: bold;">${alert.attack_type.toUpperCase()}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #64748b;">Source IP</td>
          <td style="padding: 8px 12px; font-weight: bold;">${alert.sourceIp}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #64748b;">Anomaly Score</td>
          <td style="padding: 8px 12px; font-weight: bold;">${(alert.anomaly_score * 100).toFixed(1)}%</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #64748b;">Target Path</td>
          <td style="padding: 8px 12px;">${alert.targetPath || '/'}</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; color: #64748b;">Time</td>
          <td style="padding: 8px 12px;">${new Date().toISOString()}</td>
        </tr>
      </table>

      <p style="color: #64748b; margin-top: 20px; font-size: 12px;">
        This is an automated alert from the Cyber Attack Log Analyzer Dashboard.
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Cyber Attack Analyzer" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_TO || process.env.EMAIL_USER,
      subject: `🚨 [${alert.severity}] ${alert.attack_type.toUpperCase()} Attack Detected from ${alert.sourceIp}`,
      html: htmlContent
    });
    console.log(`[NotificationService] Email alert sent for ${alert.sourceIp}`);
    return true;
  } catch (error) {
    console.error('[NotificationService] Email send failed:', error.message);
    return false;
  }
}

module.exports = {
  initializeTransporter,
  isDuplicate,
  sendEmailAlert
};
