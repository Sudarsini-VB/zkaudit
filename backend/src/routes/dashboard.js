const express = require('express');
const router = express.Router();
const fl = require('../services/federatedLearning');
const monitor = require('../services/continuousMonitor');
const zkp = require('../services/zkpEngine');

/**
 * GET /api/dashboard/overview
 * Main dashboard stats
 */
router.get('/overview', (req, res) => {
  try {
    const network = fl.getNetworkStats();
    const alerts = monitor.getAlerts();

    // Simulate live metrics
    const now = Date.now();
    res.json({
      success: true,
      overview: {
        totalProofsGenerated: 1247 + Math.floor(Math.random() * 10),
        totalProofsVerified: 1231 + Math.floor(Math.random() * 10),
        activeEntities: 38,
        activeAudits: 5,
        alertCount: alerts.length,
        criticalAlerts: alerts.filter(a => a.severity === 'CRITICAL').length,
        network: {
          nodes: network.totalNodes,
          activeNodes: network.activeNodes,
          currentRound: network.currentRound,
          modelAccuracy: (network.globalAccuracy * 100).toFixed(2) + '%'
        },
        recentActivity: generateRecentActivity(),
        systemHealth: {
          zkpEngine: 'OPERATIONAL',
          federatedNetwork: 'OPERATIONAL',
          continuousMonitor: 'OPERATIONAL',
          blockchainSync: 'OPERATIONAL'
        }
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/dashboard/metrics
 * Time series data for charts
 */
router.get('/metrics', (req, res) => {
  try {
    const days = parseInt(req.query.days || '30');
    const now = Date.now();

    const proofVolume = [];
    const riskScores = [];
    const accuracyHistory = [];

    for (let i = days; i >= 0; i--) {
      const ts = new Date(now - i * 86400000).toISOString().split('T')[0];
      proofVolume.push({
        date: ts,
        solvency: Math.floor(20 + Math.random() * 30),
        compliance: Math.floor(15 + Math.random() * 25),
        risk: Math.floor(10 + Math.random() * 20)
      });
      riskScores.push({
        date: ts,
        avgRisk: parseFloat((0.25 + Math.sin(i / 7) * 0.1 + Math.random() * 0.05).toFixed(3)),
        highRiskEntities: Math.floor(2 + Math.random() * 4)
      });
      accuracyHistory.push({
        date: ts,
        accuracy: parseFloat(Math.min(0.97, 0.62 + (days - i) * 0.012 + Math.random() * 0.005).toFixed(4)),
        loss: parseFloat(Math.max(0.05, 1.42 - (days - i) * 0.04 + Math.random() * 0.01).toFixed(4))
      });
    }

    res.json({
      success: true,
      metrics: { proofVolume, riskScores, accuracyHistory }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/dashboard/entities
 * List of monitored entities with their status
 */
router.get('/entities', (req, res) => {
  try {
    const entities = [
      { id: 'ENT-001', name: 'Nexus Capital DeFi', type: 'DEX', riskLevel: 'LOW', lastProof: new Date(Date.now() - 300000).toISOString(), solvencyVerified: true, complianceVerified: true },
      { id: 'ENT-002', name: 'Helix Lending Protocol', type: 'LENDING', riskLevel: 'MEDIUM', lastProof: new Date(Date.now() - 600000).toISOString(), solvencyVerified: true, complianceVerified: true },
      { id: 'ENT-003', name: 'Quantum Yield Vault', type: 'YIELD', riskLevel: 'HIGH', lastProof: new Date(Date.now() - 900000).toISOString(), solvencyVerified: true, complianceVerified: false },
      { id: 'ENT-004', name: 'Apex Derivatives DAO', type: 'DERIVATIVES', riskLevel: 'MEDIUM', lastProof: new Date(Date.now() - 1200000).toISOString(), solvencyVerified: true, complianceVerified: true },
      { id: 'ENT-005', name: 'Meridian Stablecoin', type: 'STABLECOIN', riskLevel: 'LOW', lastProof: new Date(Date.now() - 1500000).toISOString(), solvencyVerified: true, complianceVerified: true },
      { id: 'ENT-006', name: 'Vertex Bridge Protocol', type: 'BRIDGE', riskLevel: 'HIGH', lastProof: new Date(Date.now() - 1800000).toISOString(), solvencyVerified: false, complianceVerified: true },
    ];
    res.json({ success: true, entities });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/dashboard/simulate
 * Trigger a full demo simulation
 */
router.post('/simulate', (req, res) => {
  try {
    const entityId = 'SIM-' + Date.now();

    // Generate proofs
    const solvency = zkp.generateSolvencyProof({ assets: 8500000, liabilities: 4200000 });
    const compliance = zkp.generateComplianceProof({
      transactions: Array.from({ length: 200 }, (_, i) => ({
        id: 'tx_' + i,
        amount: Math.random() * 50000,
        kycVerified: Math.random() > 0.03
      })),
      ruleset: 'AML_FATF_2024'
    });
    const risk = zkp.generateRiskProof({ valueAtRisk: 0.019, liquidityRatio: 1.72, leverageRatio: 2.9 });

    // Record checkpoint
    monitor.recordCheckpoint(entityId, {
      assets: 8500000, liabilities: 4200000,
      liquidityRatio: 1.72, leverageRatio: 2.9
    });

    // Verify all
    const verifications = [solvency, compliance, risk].map(p => ({
      proofId: p.proofId, type: p.type, ...zkp.verifyProof(p)
    }));

    res.json({
      success: true,
      simulation: {
        entityId,
        proofs: [solvency, compliance, risk].map(p => ({
          proofId: p.proofId, type: p.type,
          verified: p.verified, timestamp: p.timestamp,
          metadata: p.metadata
        })),
        verifications,
        allPassed: verifications.every(v => v.valid),
        message: 'Full ZK audit simulation complete — zero raw data disclosed'
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function generateRecentActivity() {
  const types = ['SOLVENCY_PROOF', 'COMPLIANCE_CHECK', 'RISK_ASSESSMENT', 'FL_ROUND', 'ALERT_CLEARED', 'AUDIT_COMPLETE'];
  const entities = ['Nexus Capital', 'Helix Lending', 'Quantum Yield', 'Apex Derivatives', 'Meridian Stable'];
  return Array.from({ length: 8 }, (_, i) => ({
    id: i,
    type: types[Math.floor(Math.random() * types.length)],
    entity: entities[Math.floor(Math.random() * entities.length)],
    timestamp: new Date(Date.now() - i * 180000).toISOString(),
    status: Math.random() > 0.1 ? 'SUCCESS' : 'FLAGGED'
  }));
}

module.exports = router;
