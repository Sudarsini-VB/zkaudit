const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const zkp = require('../services/zkpEngine');
const monitor = require('../services/continuousMonitor');

// In-memory proof store
const proofStore = new Map();

/**
 * POST /api/proofs/solvency
 * Generate a ZK solvency proof
 */
router.post('/solvency', (req, res) => {
  try {
    const {
      entityId = 'entity_' + uuidv4().slice(0, 8),
      assets,
      liabilities,
      threshold
    } = req.body;

    if (assets === undefined || liabilities === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: assets, liabilities'
      });
    }

    const proof = zkp.generateSolvencyProof({ assets, liabilities, threshold });
    proof.entityId = entityId;
    proofStore.set(proof.proofId, proof);

    // Record in continuous monitor
    monitor.recordCheckpoint(entityId, {
      assets,
      liabilities,
      liquidityRatio: 1.4 + Math.random() * 0.3,
      leverageRatio: 2.5 + Math.random() * 1.5
    });

    res.json({
      success: true,
      proof: sanitizeForAuditor(proof)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/proofs/compliance
 * Generate a ZK compliance proof
 */
router.post('/compliance', (req, res) => {
  try {
    const {
      entityId = 'entity_' + uuidv4().slice(0, 8),
      transactions = [],
      ruleset
    } = req.body;

    const proof = zkp.generateComplianceProof({ transactions, ruleset });
    proof.entityId = entityId;
    proofStore.set(proof.proofId, proof);

    res.json({
      success: true,
      proof: sanitizeForAuditor(proof)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/proofs/risk
 * Generate a ZK risk metrics proof
 */
router.post('/risk', (req, res) => {
  try {
    const { entityId = 'entity_' + uuidv4().slice(0, 8), ...riskData } = req.body;

    const proof = zkp.generateRiskProof(riskData);
    proof.entityId = entityId;
    proofStore.set(proof.proofId, proof);

    res.json({
      success: true,
      proof: sanitizeForAuditor(proof)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/proofs/verify/:proofId
 * Verify a specific proof (auditor endpoint)
 */
router.post('/verify/:proofId', (req, res) => {
  try {
    const { proofId } = req.params;
    const storedProof = proofStore.get(proofId);

    if (!storedProof) {
      return res.status(404).json({ error: 'Proof not found', proofId });
    }

    const result = zkp.verifyProof(storedProof);

    res.json({
      proofId,
      type: storedProof.type,
      ...result,
      message: result.valid
        ? 'Proof verified. Entity is compliant. No raw data was disclosed.'
        : 'Proof verification failed.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/proofs/rolling/:entityId
 * Get rolling window proof for anti-window-dressing verification
 */
router.get('/rolling/:entityId', (req, res) => {
  try {
    const { entityId } = req.params;
    const { days = 30 } = req.query;

    const rollingProof = monitor.generateRollingWindowProof(entityId, parseInt(days));

    res.json({ success: true, rollingProof });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/proofs/timeline/:entityId
 */
router.get('/timeline/:entityId', (req, res) => {
  try {
    const timeline = monitor.getTimeline(req.params.entityId);
    res.json({ success: true, timeline });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/proofs/alerts
 */
router.get('/alerts', (req, res) => {
  try {
    const { entityId } = req.query;
    const alerts = monitor.getAlerts(entityId);
    res.json({ success: true, alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/proofs - list all proofs (metadata only, no raw data)
 */
router.get('/', (req, res) => {
  const list = Array.from(proofStore.values())
    .map(p => sanitizeForAuditor(p))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 50);

  res.json({ success: true, count: list.length, proofs: list });
});

// Strip raw financial data before sending to auditors
function sanitizeForAuditor(proof) {
  return {
    proofId: proof.proofId,
    entityId: proof.entityId,
    type: proof.type,
    timestamp: proof.timestamp,
    verified: proof.verified,
    publicSignals: proof.publicSignals,
    metadata: proof.metadata,
    proof: {
      protocol: proof.proof.protocol,
      curve: proof.proof.curve,
      pi_a_hash: require('crypto').createHash('sha256')
        .update(JSON.stringify(proof.proof.pi_a)).digest('hex').slice(0, 16) + '...',
      pi_b_hash: require('crypto').createHash('sha256')
        .update(JSON.stringify(proof.proof.pi_b)).digest('hex').slice(0, 16) + '...',
      pi_c_hash: require('crypto').createHash('sha256')
        .update(JSON.stringify(proof.proof.pi_c)).digest('hex').slice(0, 16) + '...'
    }
  };
}

module.exports = router;
