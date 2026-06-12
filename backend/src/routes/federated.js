const express = require('express');
const router = express.Router();
const fl = require('../services/federatedLearning');

/**
 * POST /api/federated/register
 * Register a new node in the federated network
 */
router.post('/register', (req, res) => {
  try {
    const { nodeId, institution, region, dataSize } = req.body;
    if (!nodeId) return res.status(400).json({ error: 'nodeId required' });

    const node = fl.registerNode(nodeId, { institution, region, dataSize });
    res.json({ success: true, node });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/federated/train
 * Submit local gradients for a training round
 */
router.post('/train', (req, res) => {
  try {
    const {
      nodeId,
      features = generateSyntheticFeatures(50),
      labels = generateSyntheticLabels(50),
      epochs = 5
    } = req.body;

    // Local training
    const rawGradients = fl.localTrain(nodeId, features, labels, epochs);

    // Apply differential privacy before "sending" to server
    const privateGradients = fl.addDifferentialPrivacyNoise(rawGradients, 1.0, 1e-5);

    // In a real system, you'd aggregate from N nodes. Simulate with 4 virtual nodes.
    const allGradients = [
      privateGradients,
      fl.addDifferentialPrivacyNoise(
        fl.localTrain('sim_node_1', generateSyntheticFeatures(40), generateSyntheticLabels(40)),
        1.0, 1e-5
      ),
      fl.addDifferentialPrivacyNoise(
        fl.localTrain('sim_node_2', generateSyntheticFeatures(60), generateSyntheticLabels(60)),
        1.0, 1e-5
      )
    ];

    const aggregated = fl.federatedAveraging(allGradients);
    const update = fl.updateGlobalModel(aggregated);

    res.json({
      success: true,
      trainingRound: update.round,
      globalAccuracy: update.accuracy,
      globalLoss: update.loss,
      modelHash: update.modelHash,
      privacyGuarantees: {
        mechanism: 'Gaussian',
        epsilon: privateGradients.epsilon,
        delta: privateGradients.delta,
        noiseScale: privateGradients.noiseScale,
        description: 'Local gradients perturbed with calibrated Gaussian noise before aggregation'
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/federated/predict
 * Get risk prediction from global model
 */
router.post('/predict', (req, res) => {
  try {
    const { features } = req.body;
    if (!features || !Array.isArray(features)) {
      return res.status(400).json({ error: 'features array required' });
    }

    const prediction = fl.predictRiskScore(features);
    res.json({ success: true, prediction });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/federated/network
 * Get federated network statistics
 */
router.get('/network', (req, res) => {
  try {
    res.json({ success: true, network: fl.getNetworkStats() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/federated/model
 * Get current global model metadata (not weights — those stay on-chain)
 */
router.get('/model', (req, res) => {
  try {
    const stats = fl.getNetworkStats();
    res.json({
      success: true,
      model: {
        round: stats.currentRound,
        accuracy: stats.globalAccuracy,
        loss: stats.globalLoss,
        hash: stats.modelHash,
        architecture: 'FeedForward-8-4-2',
        features: [
          'debt_to_equity', 'current_ratio', 'quick_ratio',
          'transaction_volume_7d', 'counterparty_concentration',
          'market_volatility_exposure', 'leverage_ratio', 'cash_reserves'
        ],
        privacyBudget: stats.privacyBudget
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helpers
function generateSyntheticFeatures(n) {
  return Array.from({ length: n }, () =>
    Array.from({ length: 8 }, () => Math.random())
  );
}

function generateSyntheticLabels(n) {
  return Array.from({ length: n }, () => Math.random() > 0.2 ? 1 : 0);
}

module.exports = router;
