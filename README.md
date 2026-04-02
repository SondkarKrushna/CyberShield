# 🛡️ CyberShield — AI-Powered Cyber Attack Log Analyzer Dashboard

A full-stack cybersecurity dashboard with **ML-based anomaly detection**, **real-time monitoring**, and **live notification system**.

![Architecture](https://img.shields.io/badge/Architecture-Microservices-blue)
![Python](https://img.shields.io/badge/ML-Python%20Flask-green)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20Express-yellow)
![React](https://img.shields.io/badge/Frontend-React%20Vite-cyan)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-brightgreen)

---

## 📐 Architecture

```
┌─────────────┐    ┌──────────────┐    ┌──────────────────┐
│   Frontend   │◄──►│   Backend    │◄──►│   ML Service      │
│  React+Vite  │    │ Express+WS   │    │  Flask+sklearn    │
│  Port: 5173  │    │  Port: 3001  │    │   Port: 5000      │
└─────────────┘    └──────┬───────┘    └──────────────────┘
                          │
                   ┌──────▼───────┐
                   │   MongoDB    │
                   │  Port: 27017 │
                   └──────────────┘
```

### Key Features

| Feature | Description |
|---------|-------------|
| 🤖 ML Anomaly Detection | Isolation Forest + Random Forest for attack classification |
| 📊 Real-time Dashboard | Live stats, charts, and log table with Socket.IO |
| 🗺️ Threat Map | World map with attacker geolocation markers |
| 🔔 Live Notifications | Toast alerts + optional sound for HIGH/CRITICAL attacks |
| 📧 Email Alerts | Nodemailer integration for critical attack notifications |
| ⚡ Attack Simulation | Built-in simulator for testing (DDoS, brute force, SQLi, etc.) |
| 🏴‍☠️ Top Attackers | Ranked attacker IPs with geo data |
| 📈 Trend Analytics | 24h attack trend charts and distribution analysis |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** v18+ 
- **Python** 3.9+
- **MongoDB** running locally on port 27017

### 1. Clone & Setup

```bash
cd "final year project"
```

### 2. Start ML Service

```bash
cd ml-service
pip install -r requirements.txt
python train.py          # Train the ML models (run once)
python app.py            # Start Flask API on port 5000
```

### 3. Start Backend

```bash
cd backend
npm install
# Edit .env if needed (MongoDB URI, email config, etc.)
node server.js           # Start Express on port 3001
```

### 4. Start Frontend

```bash
cd frontend
npm install
npm run dev              # Start Vite dev server on port 5173
```

### 5. Open Dashboard

Open [http://localhost:5173](http://localhost:5173) in your browser.

Click **⚡ Simulate Attack** to generate test data and see the dashboard in action!

---

## 🗂️ Project Structure

```
├── ml-service/                 # Python ML API
│   ├── app.py                  # Flask REST API (/predict endpoint)
│   ├── train.py                # Model training script
│   ├── requirements.txt        # Python dependencies
│   ├── models/
│   │   ├── anomaly_detector.py # Isolation Forest wrapper
│   │   ├── attack_classifier.py# Random Forest classifier
│   │   └── feature_engineering.py# Feature extraction
│   ├── data/
│   │   └── sample_logs.json    # Sample test logs
│   └── saved_models/           # Trained model files (after training)
│
├── backend/                    # Node.js Backend
│   ├── server.js               # Express + Socket.IO server
│   ├── package.json
│   ├── .env                    # Environment variables
│   ├── models/
│   │   ├── Log.js              # Log schema
│   │   ├── Alert.js            # Alert schema
│   │   └── IPReputation.js     # IP reputation cache schema
│   ├── routes/
│   │   ├── logs.js             # POST/GET /api/logs
│   │   ├── alerts.js           # POST/GET /api/alerts
│   │   ├── dashboard.js        # GET /api/dashboard/stats
│   │   └── simulate.js         # POST /api/simulate
│   └── services/
│       ├── mlService.js        # ML API client
│       ├── notificationService.js # Email + dedup logic
│       └── geoService.js       # GeoIP lookup
│
├── frontend/                   # React Frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── App.jsx             # Root with sidebar layout
│       ├── main.jsx            # Entry point
│       ├── index.css           # Dark cybersecurity theme
│       ├── pages/
│       │   └── Dashboard.jsx   # Main dashboard page
│       ├── components/
│       │   ├── StatCard.jsx    # Stat cards
│       │   ├── AlertPanel.jsx  # Real-time alerts
│       │   ├── AttackChart.jsx # Trend + distribution charts
│       │   ├── LogTable.jsx    # Live log table
│       │   ├── TopAttackers.jsx# Top attacker IPs
│       │   ├── AttackerMap.jsx # World map visualization
│       │   └── Toast.jsx       # Toast notifications
│       ├── hooks/
│       │   └── useSocket.js    # Socket.IO hook
│       └── services/
│           └── api.js          # Axios API client
│
└── README.md
```

---

## 🔌 API Endpoints

### ML Service (Port 5000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/predict` | Analyze logs, return attack predictions |
| GET | `/health` | Health check |
| GET | `/model-info` | Model information |

### Backend (Port 3001)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/logs` | Receive & analyze logs |
| GET | `/api/logs` | Fetch log history |
| POST | `/api/alert` | Create manual alert |
| GET | `/api/alerts` | Fetch alert history |
| PATCH | `/api/alerts/:id/acknowledge` | Acknowledge alert |
| GET | `/api/dashboard/stats` | Dashboard statistics |
| POST | `/api/simulate` | Simulate attacks |
| GET | `/api/health` | System health check |

---

## ⚙️ Configuration

Edit `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/cyber-attack-analyzer
ML_SERVICE_URL=http://localhost:5000
PORT=3001
ANOMALY_THRESHOLD=0.6

# Email alerts (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_TO=admin@example.com
```

---

## 🧪 Testing

### Simulate Attacks via API

```bash
# Mixed attack simulation (15 logs)
curl -X POST http://localhost:3001/api/simulate -H "Content-Type: application/json" -d "{\"count\": 15, \"type\": \"mixed\"}"

# DDoS simulation
curl -X POST http://localhost:3001/api/simulate -H "Content-Type: application/json" -d "{\"count\": 10, \"type\": \"ddos\"}"

# Brute force simulation
curl -X POST http://localhost:3001/api/simulate -H "Content-Type: application/json" -d "{\"count\": 10, \"type\": \"brute_force\"}"
```

### Or use the Dashboard UI

Click the **⚡ Simulate Attack** button in the dashboard header to generate test data instantly.

---

## 🎨 Attack Types Detected

| Attack | Description | Severity |
|--------|-------------|----------|
| DDoS | Distributed Denial of Service | HIGH |
| Brute Force | Credential stuffing / login attacks | HIGH |
| SQL Injection | Database injection attempts | CRITICAL |
| Port Scan | Network reconnaissance | MEDIUM |
| XSS | Cross-site scripting | MEDIUM |

---

## 📄 License

This project is for educational purposes. Built as a final year project.
