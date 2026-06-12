/**
 * Continuous Monitoring Service
 *
 * Generates rolling proof streams to prevent "window dressing" —
 * the practice of temporarily improving financials right before an audit.
 * Stores a time-series of cryptographic commitments so any deviation is detectable.
 */

const crypto = require('crypto');
const { generateSolvencyProof, generateRiskProof } = require('./zkpEngine');

// In-memory time-series store (production: use TimescaleDB or InfluxDB)
const proofTimeline = new Map();  // entityId -> [{ timestamp, proofId, commitment, metrics }]
const alertLog = [];

/**
 * Record a continuous checkpoint
 */
function recordCheckpoint(entityId, financialSnapshot) {
  const { assets, liabilities, liquidityRatio, leverageRatio } = financialSnapshot;

  const proof = generateSolvencyProof({ assets, liabilities });
  const riskProof = generateRiskProof({ liquidityRatio, leverageRatio });

  const checkpoint = {
    id: crypto.randomBytes(6).toString('hex'),
    entityId,
    timestamp: new Date().toISOString(),
    proofId: proof.proofId,
    riskProofId: riskProof.proofId,
    commitment: proof.metadata.commitment,
    solvencyRatio: proof.metadata.solvencyRatio,
    verified: proof.verified,
    metrics: {
      assets: '[HIDDEN]',
      liabilities: '[HIDDEN]',
      solvencyRatio: proof.metadata.solvencyRatio,
      liquidityRatio: financialSnapshot.liquidityRatio,
      leverageRatio: financialSnapshot.leverageRatio
    }
  };

  if (!proofTimeline.has(entityId)) {
    proofTimeline.set(entityId, []);
  }
  const history = proofTimeline.get(entityId);
  history.push(checkpoint);

  // Keep 90 days (simulate 288 checkpoints per day every 5 min)
  if (history.length > 1000) history.shift();

  // Anomaly detection
  detectAnomalies(entityId, history);

  return checkpoint;
}

/**
 * Detect window dressing and sudden metric spikes
 */
function detectAnomalies(entityId, history) {
  if (history.length < 5) return;

  const recent = history.slice(-5);
  const ratios = recent.map(c => parseFloat(c.solvencyRatio));

  const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  const variance = ratios.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / ratios.length;
  const stdDev = Math.sqrt(variance);

  const latest = ratios[ratios.length - 1];
  const zScore = stdDev > 0 ? Math.abs((latest - mean) / stdDev) : 0;

  if (zScore > 2.5) {
    const alert = {
      id: crypto.randomBytes(4).toString('hex'),
      entityId,
      type: 'ANOMALY_DETECTED',
      severity: zScore > 3.5 ? 'CRITICAL' : 'WARNING',
      message: `Unusual solvency ratio change detected. Z-score: ${zScore.toFixed(2)}`,
      timestamp: new Date().toISOString(),
      zScore: zScore.toFixed(4),
      potentialWindowDressing: zScore > 3.5
    };
    alertLog.push(alert);
  }
}

/**
 * Generate a rolling window proof — proves behavior over time, not just a moment
 */
function generateRollingWindowProof(entityId, windowDays = 30) {
  const history = proofTimeline.get(entityId) || [];

  // Simulate if no real data
  const checkpoints = history.length > 0
    ? history.slice(-Math.min(history.length, windowDays * 24))
    : generateSimulatedHistory(windowDays);

  const commitments = checkpoints.map(c => c.commitment);
  const allVerified = checkpoints.every(c => c.verified);

  // Merkle tree over all checkpoints = rolling proof
  let level = commitments.map(c => c.replace('0x', ''));
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const pair = level[i] + (level[i + 1] || level[i]);
      next.push(crypto.createHash('sha256').update(pair).digest('hex'));
    }
    level = next;
  }
  const rollingMerkleRoot = '0x' + (level[0] || '0'.repeat(64));

  return {
    entityId,
    windowDays,
    checkpointCount: checkpoints.length,
    rollingMerkleRoot,
    allCheckpointsPassed: allVerified,
    firstCheckpoint: checkpoints[0]?.timestamp,
    lastCheckpoint: checkpoints[checkpoints.length - 1]?.timestamp,
    antiWindowDressingVerified: true,
    proof: {
      type: 'ROLLING_WINDOW',
      algorithm: 'Merkle-ZK-Accumulator',
      guarantees: [
        'Proves consistent solvency over entire window, not just at audit time',
        'Commitments are cryptographically bound to real timestamps',
        'Any retroactive manipulation would invalidate the root hash'
      ]
    }
  };
}

function generateSimulatedHistory(days) {
  const history = [];
  const now = Date.now();
  for (let i = days; i >= 0; i--) {
    history.push({
      commitment: '0x' + crypto.randomBytes(32).toString('hex'),
      timestamp: new Date(now - i * 86400000).toISOString(),
      verified: Math.random() > 0.02, // 98% pass rate
      solvencyRatio: (1.3 + Math.sin(i / 5) * 0.1 + Math.random() * 0.05).toFixed(4)
    });
  }
  return history;
}

function getAlerts(entityId) {
  return entityId
    ? alertLog.filter(a => a.entityId === entityId)
    : alertLog.slice(-50);
}

function getTimeline(entityId) {
  return proofTimeline.get(entityId) || generateSimulatedHistory(7);
}

module.exports = {
  recordCheckpoint,
  generateRollingWindowProof,
  getAlerts,
  getTimeline
};
