/**
 * ML Service Client
 * Communicates with the Python ML API for predictions.
 */

const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5000';

/**
 * Send logs to the ML service for prediction.
 * @param {Array} logs - Array of log objects.
 * @returns {Array} Prediction results.
 */
async function getPredictions(logs) {
  try {
    const response = await axios.post(`${ML_SERVICE_URL}/predict`, {
      logs: logs
    }, {
      timeout: 10000 // 10 second timeout
    });

    return response.data.predictions;
  } catch (error) {
    console.error('[MLService] Prediction request failed:', error.message);

    // Return default predictions on failure (graceful degradation)
    return logs.map(() => ({
      anomaly_score: 0,
      is_anomaly: false,
      attack_type: 'normal',
      severity: 'LOW',
      confidence: 0
    }));
  }
}

/**
 * Check ML service health status.
 * @returns {Object} Health status.
 */
async function checkHealth() {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`, { timeout: 5000 });
    return response.data;
  } catch (error) {
    return { status: 'unreachable', error: error.message };
  }
}

module.exports = { getPredictions, checkHealth };
