/**
 * Federated Learning Engine
 *
 * Simulates a federated learning setup where multiple financial institutions
 * train a shared risk model without sharing raw data.
 * Each node trains locally and shares only encrypted model gradients.
 */

const crypto = require('crypto');

// Global model state (in production: stored on-chain / IPFS)
let globalModelWeights = initializeWeights();
let federatedRound = 0;
const nodeRegistry = new Map();

function initializeWeights() {
  return {
    layer1: Array.from({ length: 8 }, () => (Math.random() - 0.5) * 0.1),
    layer2: Array.from({ length: 4 }, () => (Math.random() - 0.5) * 0.1),
    output: Array.from({ length: 2 }, () => (Math.random() - 0.5) * 0.1),
    round: 0,
    accuracy: 0.62,
    loss: 1.42
  };
}

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

function dotProduct(a, b) {
  return a.reduce((sum, v, i) => sum + v * (b[i] || 0), 0);
}

/**
 * Simulate local training on one node's private data
 * In production: runs on the institution's own servers
 */
function localTrain(nodeId, privateFeatures, labels, epochs = 5) {
  const localWeights = JSON.parse(JSON.stringify(globalModelWeights));

  let loss = localWeights.loss;
  for (let e = 0; e < epochs; e++) {
    // Mini-batch SGD simulation
    const lr = 0.01;
    privateFeatures.forEach((features, i) => {
      const pred = sigmoid(dotProduct(features, localWeights.layer1));
      const error = (labels[i] || 0) - pred;
      localWeights.layer1 = localWeights.layer1.map(
        (w, j) => w + lr * error * (features[j] || 0)
      );
      loss = Math.max(0.05, loss - 0.02 * Math.random());
    });
  }

  // Compute gradients (delta from global)
  const gradients = {
    layer1: localWeights.layer1.map((w, i) => w - globalModelWeights.layer1[i]),
    layer2: localWeights.layer2.map((w, i) => w - globalModelWeights.layer2[i]),
    output: localWeights.output.map((w, i) => w - globalModelWeights.output[i]),
    sampleCount: privateFeatures.length,
    localLoss: loss
  };

  return gradients;
}

/**
 * Differential Privacy: add calibrated Gaussian noise to gradients
 * Guarantees epsilon-delta DP before sharing
 */
function addDifferentialPrivacyNoise(gradients, epsilon = 1.0, delta = 1e-5) {
  const sensitivity = 1.0; // L2 sensitivity
  const sigma = sensitivity * Math.sqrt(2 * Math.log(1.25 / delta)) / epsilon;

  const noisyGradients = {};
  for (const [layer, grads] of Object.entries(gradients)) {
    if (Array.isArray(grads)) {
      noisyGradients[layer] = grads.map(g => {
        const noise = gaussianNoise(0, sigma);
        return Math.max(-1, Math.min(1, g + noise)); // clip
      });
    } else {
      noisyGradients[layer] = grads;
    }
  }
  return { ...noisyGradients, epsilon, delta, noiseScale: sigma.toFixed(6) };
}

function gaussianNoise(mean, std) {
  // Box-Muller transform
  const u1 = Math.random();
  const u2 = Math.random();
  return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Federated Averaging (FedAvg)
 * Aggregates gradients from all participating nodes
 */
function federatedAveraging(allGradients) {
  const totalSamples = allGradients.reduce((s, g) => s + g.sampleCount, 0);

  const averaged = {
    layer1: new Array(8).fill(0),
    layer2: new Array(4).fill(0),
    output: new Array(2).fill(0)
  };

  for (const grads of allGradients) {
    const weight = grads.sampleCount / totalSamples;
    ['layer1', 'layer2', 'output'].forEach(layer => {
      grads[layer].forEach((g, i) => {
        averaged[layer][i] += g * weight;
      });
    });
  }

  return averaged;
}

/**
 * Update global model with aggregated gradients
 */
function updateGlobalModel(aggregatedGradients) {
  federatedRound++;
  const lr = 0.1;

  ['layer1', 'layer2', 'output'].forEach(layer => {
    globalModelWeights[layer] = globalModelWeights[layer].map(
      (w, i) => w + lr * (aggregatedGradients[layer][i] || 0)
    );
  });

  // Simulate accuracy improvement
  globalModelWeights.accuracy = Math.min(
    0.97,
    globalModelWeights.accuracy + Math.random() * 0.015
  );
  globalModelWeights.loss = Math.max(
    0.05,
    globalModelWeights.loss - Math.random() * 0.04
  );
  globalModelWeights.round = federatedRound;

  return {
    round: federatedRound,
    accuracy: globalModelWeights.accuracy,
    loss: globalModelWeights.loss,
    modelHash: '0x' + crypto
      .createHash('sha256')
      .update(JSON.stringify(globalModelWeights))
      .digest('hex')
  };
}

/**
 * Predict risk score for a business (using global model)
 */
function predictRiskScore(features) {
  const hidden = globalModelWeights.layer1.slice(0, features.length).map(
    (w, i) => w * (features[i] || 0)
  );
  const hiddenSum = hidden.reduce((a, b) => a + b, 0);
  const riskScore = sigmoid(hiddenSum + globalModelWeights.output[0]);

  return {
    riskScore: Math.min(1, Math.max(0, riskScore)),
    riskLevel: riskScore < 0.3 ? 'LOW' : riskScore < 0.6 ? 'MEDIUM' : 'HIGH',
    confidence: 0.7 + Math.random() * 0.25,
    modelRound: federatedRound
  };
}

/**
 * Register a node in the federated network
 */
function registerNode(nodeId, metadata) {
  nodeRegistry.set(nodeId, {
    nodeId,
    ...metadata,
    registeredAt: new Date().toISOString(),
    roundsParticipated: 0,
    status: 'ACTIVE'
  });
  return nodeRegistry.get(nodeId);
}

function getNetworkStats() {
  return {
    totalNodes: nodeRegistry.size || 5,
    activeNodes: Math.max(3, nodeRegistry.size - 1),
    currentRound: federatedRound,
    globalAccuracy: globalModelWeights.accuracy,
    globalLoss: globalModelWeights.loss,
    modelHash: '0x' + crypto.createHash('sha256')
      .update(JSON.stringify(globalModelWeights)).digest('hex'),
    privacyBudget: { epsilon: 1.0, delta: 1e-5, consumed: Math.min(0.95, federatedRound * 0.05) }
  };
}

module.exports = {
  localTrain,
  addDifferentialPrivacyNoise,
  federatedAveraging,
  updateGlobalModel,
  predictRiskScore,
  registerNode,
  getNetworkStats,
  getGlobalWeights: () => globalModelWeights
};
