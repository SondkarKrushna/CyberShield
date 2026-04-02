/**
 * Attack Simulation Router
 * POST /api/simulate - Generate fake attack logs for testing
 */

const express = require('express');
const router = express.Router();
const axios = require('axios');

// Attacker IPs for simulation
const ATTACKER_IPS = [
  '203.0.113.42', '45.33.32.156', '198.51.100.23', '91.234.56.78',
  '185.220.101.42', '103.45.67.89', '177.54.32.10', '41.215.67.89',
  '156.78.90.12', '118.45.67.23', '88.123.45.67', '78.90.12.34'
];

const NORMAL_IPS = [
  '192.168.1.100', '192.168.1.101', '10.0.0.50', '172.16.0.1',
  '192.168.2.55', '10.0.1.30', '172.16.1.10'
];

const PATHS = {
  normal: ['/', '/dashboard', '/api/users', '/api/products', '/about', '/contact', '/profile'],
  ddos: ['/', '/api/health', '/api/status', '/index.html'],
  brute_force: ['/login', '/api/auth/login', '/admin/login', '/wp-login.php'],
  sql_injection: [
    "/api/users?id=1' OR 1=1--",
    "/api/products?search='; DROP TABLE users;--",
    "/api/data?id=1 UNION SELECT * FROM passwords--",
    "/api/search?q=admin'--"
  ],
  port_scan: ['/', '/admin', '/wp-admin', '/.env', '/config', '/api', '/graphql'],
  xss: [
    "/search?q=<script>alert('xss')</script>",
    "/comment?text=<img src=x onerror=alert(1)>",
    "/api/feedback?msg=<script>document.cookie</script>",
    "/profile?name=<svg onload=alert('xss')>"
  ]
};

const USER_AGENTS = {
  normal: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
    'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0'
  ],
  attack: [
    'python-requests/2.28.0',
    'sqlmap/1.7',
    'Nmap/7.93',
    'curl/7.88.0',
    'Burp Suite/2023.10',
    'Nikto/2.5.0'
  ]
};

/**
 * Generate a random log entry based on attack type.
 */
function generateLog(attackType) {
  const isNormal = attackType === 'normal';
  const ip = isNormal
    ? NORMAL_IPS[Math.floor(Math.random() * NORMAL_IPS.length)]
    : ATTACKER_IPS[Math.floor(Math.random() * ATTACKER_IPS.length)];

  const paths = PATHS[attackType] || PATHS.normal;
  const path = paths[Math.floor(Math.random() * paths.length)];

  const userAgents = isNormal ? USER_AGENTS.normal : USER_AGENTS.attack;
  const userAgent = userAgents[Math.floor(Math.random() * userAgents.length)];

  // Status codes vary by attack type
  let status;
  switch (attackType) {
    case 'brute_force':
      status = Math.random() > 0.1 ? 401 : 200;
      break;
    case 'sql_injection':
      status = [200, 500, 403][Math.floor(Math.random() * 3)];
      break;
    case 'port_scan':
      status = [200, 403, 404, 503][Math.floor(Math.random() * 4)];
      break;
    case 'ddos':
      status = Math.random() > 0.3 ? 503 : 200;
      break;
    case 'xss':
      status = Math.random() > 0.2 ? 200 : 400;
      break;
    default:
      status = Math.random() > 0.05 ? 200 : 404;
  }

  // Bytes and response time vary by attack
  const bytes = attackType === 'ddos' ? Math.floor(Math.random() * 100 + 20) :
                attackType === 'sql_injection' ? Math.floor(Math.random() * 8000 + 500) :
                Math.floor(Math.random() * 5000 + 200);

  const responseTime = attackType === 'ddos' ? Math.floor(Math.random() * 20000 + 1000) :
                       attackType === 'port_scan' ? Math.floor(Math.random() * 50 + 5) :
                       Math.floor(Math.random() * 500 + 50);

  const methods = attackType === 'brute_force' ? ['POST'] :
                  attackType === 'ddos' ? ['GET', 'POST'] :
                  ['GET', 'POST', 'PUT', 'DELETE'];
  const method = methods[Math.floor(Math.random() * methods.length)];

  return {
    ip,
    timestamp: new Date().toISOString(),
    method,
    path,
    status,
    bytes,
    userAgent,
    responseTime
  };
}

/**
 * POST /api/simulate
 * Generate simulated attack logs.
 * Body: { count: 10, type: "mixed" | "ddos" | "brute_force" | ... }
 */
router.post('/', async (req, res) => {
  try {
    const count = Math.min(parseInt(req.body.count) || 10, 100);
    const type = req.body.type || 'mixed';

    const logs = [];
    const attackTypes = ['normal', 'ddos', 'brute_force', 'sql_injection', 'port_scan', 'xss'];

    for (let i = 0; i < count; i++) {
      let attackType;
      if (type === 'mixed') {
        // 40% normal, 60% various attacks
        if (Math.random() < 0.4) {
          attackType = 'normal';
        } else {
          const attacks = attackTypes.filter(t => t !== 'normal');
          attackType = attacks[Math.floor(Math.random() * attacks.length)];
        }
      } else {
        attackType = attackTypes.includes(type) ? type : 'mixed';
        if (attackType === 'mixed') {
          attackType = attackTypes[Math.floor(Math.random() * attackTypes.length)];
        }
      }

      logs.push(generateLog(attackType));
    }

    // Send logs to our own /api/logs endpoint for processing
    const backendUrl = `http://localhost:${process.env.PORT || 3001}`;
    const response = await axios.post(`${backendUrl}/api/logs`, { logs }, {
      timeout: 30000
    });

    res.json({
      message: `Simulated ${count} ${type} log entries`,
      simulation: {
        count,
        type,
        processed: response.data
      }
    });
  } catch (error) {
    console.error('[SimulateRoute] Error:', error.message);
    res.status(500).json({ error: 'Simulation failed: ' + error.message });
  }
});

module.exports = router;
