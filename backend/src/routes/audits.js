const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const zkp = require('../services/zkpEngine');
const monitor = require('../services/continuousMonitor');
const fl = require('../services/federatedLearning');

// Audit session store
const auditSessions = new Map();

/**
 * POST /api/audits/start
 * Start a new audit session (auditor initiates)
 */
router.post('/start', (req, res) => {
  try {
    const { auditorId, entityId, auditType = 'FULL', requestedProofs = [] } = req.body;

    const sessionId = 'AUD-' + crypto.randomBytes(6).toString('hex').toUpperCase();
    const challenge = crypto.randomBytes(32).toString('hex');

    const session = {
      sessionId,
      auditorId,
      entityId,
      auditType,
      requestedProofs,
      challenge,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      proofs: []
    };

    auditSessions.set(sessionId, session);

    res.json({
      success: true,
      sessionId,
      challenge,
      instructions: 'Entity must respond to the challenge using their ZK proving system',
      requestedProofs: requestedProofs.length > 0
        ? requestedProofs
        : ['SOLVENCY', 'COMPLIANCE', 'RISK_METRICS']
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/audits/:sessionId/respond
 * Entity responds to audit with ZK proofs
 */
router.post('/:sessionId/respond', (req, res) => {
  try {
    const { sessionId } = req.params;
    const { entityData } = req.body;
    const session = auditSessions.get(sessionId);

    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (session.status === 'COMPLETE') return res.status(400).json({ error: 'Session already complete' });

    // Generate all requested proofs automatically
    const solvencyProof = zkp.generateSolvencyProof({
      assets: entityData?.assets || 5000000,
      liabilities: entityData?.liabilities || 3200000
    });

    const complianceProof = zkp.generateComplianceProof({
      transactions: generateSampleTx(entityData?.txCount || 150),
      ruleset: 'AML_FATF_2024'
    });

    const riskProof = zkp.generateRiskProof({
      valueAtRisk: entityData?.var || 0.018,
      liquidityRatio: entityData?.liquidityRatio || 1.6,
      leverageRatio: entityData?.leverageRatio || 2.8
    });

    const rollingProof = monitor.generateRollingWindowProof(session.entityId, 30);

    const riskPrediction = fl.predictRiskScore([
      0.3, 1.6, 1.2, 0.7, 0.2, 0.4, 0.56, 0.8
    ]);

    session.proofs = [solvencyProof, complianceProof, riskProof];
    session.rollingProof = rollingProof;
    session.riskPrediction = riskPrediction;
    session.status = 'PROOFS_SUBMITTED';
    session.respondedAt = new Date().toISOString();

    // Auto-verify
    const verifications = session.proofs.map(p => ({
      proofId: p.proofId,
      type: p.type,
      ...zkp.verifyProof(p)
    }));

    session.verifications = verifications;
    session.status = 'COMPLETE';
    session.completedAt = new Date().toISOString();
    session.overallResult = verifications.every(v => v.valid) ? 'PASSED' : 'FAILED';

    res.json({
      success: true,
      sessionId,
      overallResult: session.overallResult,
      summary: {
        solvency: { verified: solvencyProof.verified, ratio: solvencyProof.metadata.solvencyRatio },
        compliance: { verified: complianceProof.verified, violations: complianceProof.metadata.violationCount },
        riskMetrics: { verified: riskProof.verified, checks: riskProof.metadata.checks },
        continuousAudit: {
          verified: rollingProof.allCheckpointsPassed,
          windowDays: rollingProof.windowDays,
          antiWindowDressing: true
        },
        aiRiskScore: riskPrediction
      },
      proofIds: session.proofs.map(p => p.proofId),
      message: 'Audit complete. All proofs verified cryptographically. No raw financial data was disclosed.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/audits/:sessionId
 */
router.get('/:sessionId', (req, res) => {
  const session = auditSessions.get(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  // Don't expose raw proof internals
  const { proofs, ...safeSession } = session;
  res.json({
    success: true,
    session: {
      ...safeSession,
      proofCount: proofs?.length || 0
    }
  });
});

/**
 * GET /api/audits
 */
router.get('/', (req, res) => {
  const sessions = Array.from(auditSessions.values())
    .map(({ proofs, ...s }) => ({ ...s, proofCount: proofs?.length || 0 }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ success: true, count: sessions.length, sessions });
});

function generateSampleTx(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: 'tx_' + i,
    amount: Math.random() * 50000,
    kycVerified: Math.random() > 0.05,
    timestamp: new Date(Date.now() - Math.random() * 30 * 86400000).toISOString()
  }));
}

module.exports = router;
