/**
 * API Service
 * Axios client for communicating with the backend.
 */

import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

/** Fetch dashboard statistics */
export const getDashboardStats = () => api.get('/dashboard/stats');

/** Fetch recent logs */
export const getLogs = (params = {}) => api.get('/logs', { params });

/** Fetch alert history */
export const getAlerts = (params = {}) => api.get('/alerts', { params });

/** Submit logs for analysis */
export const submitLogs = (logs) => api.post('/logs', { logs });

/** Create a manual alert */
export const createAlert = (alertData) => api.post('/alert', alertData);

/** Acknowledge an alert */
export const acknowledgeAlert = (id) => api.patch(`/alerts/${id}/acknowledge`);

/** Trigger attack simulation */
export const simulateAttack = (count = 10, type = 'mixed') =>
  api.post('/simulate', { count, type });

/** Check backend health */
export const checkHealth = () => api.get('/health');

export default api;
