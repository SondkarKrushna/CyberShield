/**
 * Main Server
 * Express + Socket.IO + MongoDB backend for the Cyber Attack Log Analyzer.
 */

require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const { initializeTransporter } = require('./services/notificationService');
const { checkHealth } = require('./services/mlService');

// ── Initialize Express ──
const app = express();
const server = http.createServer(app);

// ── Socket.IO Setup ──
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST']
  }
});

// Make io accessible to routes
app.set('io', io);

// ── Middleware ──
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ── Routes ──
app.use('/api/logs', require('./routes/logs'));
app.use('/api/alert', require('./routes/alerts'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/simulate', require('./routes/simulate'));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const mlHealth = await checkHealth();
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      backend: 'running',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      mlService: mlHealth.status || 'unknown'
    }
  });
});

// ── Socket.IO Events ──
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// ── MongoDB Connection ──
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cyber-attack-analyzer';
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Initialize email transporter
    initializeTransporter();

    // Start HTTP server
    server.listen(PORT, () => {
      console.log('\n' + '='.repeat(55));
      console.log('  🛡️  Cyber Attack Log Analyzer Backend');
      console.log('='.repeat(55));
      console.log(`  🚀 Server:    http://localhost:${PORT}`);
      console.log(`  📡 Socket.IO: ws://localhost:${PORT}`);
      console.log(`  🗄️  Database:  ${MONGODB_URI}`);
      console.log(`  🤖 ML API:    ${process.env.ML_SERVICE_URL || 'http://localhost:5000'}`);
      console.log('='.repeat(55) + '\n');
    });

    // Check ML service health
    const mlHealth = await checkHealth();
    if (mlHealth.status === 'healthy') {
      console.log('✅ ML Service is reachable');
    } else {
      console.log('⚠️  ML Service not reachable. Start it with: cd ml-service && python app.py');
    }

  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
