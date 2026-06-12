require('dotenv').config();
const express = require('express');
const cors = require('cors');

const proofRoutes = require('./routes/proofs');
const auditRoutes = require('./routes/audits');
const federatedRoutes = require('./routes/federated');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/proofs', proofRoutes);
app.use('/api/audits', auditRoutes);
app.use('/api/federated', federatedRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

app.listen(PORT, () => {
  console.log(`\n🔐 ZKAudit Backend running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard API: http://localhost:${PORT}/api/dashboard`);
  console.log(`🔑 Proofs API:    http://localhost:${PORT}/api/proofs`);
  console.log(`🤖 Federated AI:  http://localhost:${PORT}/api/federated\n`);
});
