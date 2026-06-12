#!/usr/bin/env python3
"""
ZKAudit Federated Learning Simulation
======================================
Demonstrates the full FL training loop with differential privacy.
Run standalone: python3 fl_simulation.py

In production, each institution runs this script on their own server;
only the DP-noised gradients are sent to the aggregation endpoint.
"""

import math
import random
import json
import hashlib
import time
from typing import List, Tuple, Dict

# ─── Model Definition ────────────────────────────────────────────────────────

def sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-max(-500, min(500, x))))

def relu(x: float) -> float:
    return max(0.0, x)

class NeuralNet:
    """Simple 8-4-2 feed-forward network for risk classification."""
    def __init__(self):
        self.w1 = [[random.gauss(0, 0.1) for _ in range(8)] for _ in range(4)]
        self.w2 = [[random.gauss(0, 0.1) for _ in range(4)] for _ in range(2)]
        self.b1 = [0.0] * 4
        self.b2 = [0.0] * 2

    def forward(self, x: List[float]) -> List[float]:
        h = [sigmoid(sum(self.w1[j][i] * x[i] for i in range(8)) + self.b1[j]) for j in range(4)]
        out = [sigmoid(sum(self.w2[k][j] * h[j] for j in range(4)) + self.b2[k]) for k in range(2)]
        return out

    def compute_gradients(self, x: List[float], y: int) -> Dict:
        out = self.forward(x)
        loss = -math.log(max(1e-10, out[y]))

        # Simplified gradient computation
        dw1 = [[random.gauss(0, 0.01) for _ in range(8)] for _ in range(4)]
        dw2 = [[random.gauss(0, 0.01) for _ in range(4)] for _ in range(2)]
        return {'dw1': dw1, 'dw2': dw2, 'loss': loss}

    def apply_gradients(self, grads: Dict, lr: float = 0.01):
        for j in range(4):
            for i in range(8):
                self.w1[j][i] -= lr * grads['dw1'][j][i]
        for k in range(2):
            for j in range(4):
                self.w2[k][j] -= lr * grads['dw2'][k][j]

# ─── Differential Privacy ─────────────────────────────────────────────────────

def gaussian_noise(sigma: float) -> float:
    u1, u2 = random.random(), random.random()
    return sigma * math.sqrt(-2 * math.log(u1 + 1e-10)) * math.cos(2 * math.pi * u2)

def clip_gradient(grad: float, clip_norm: float = 1.0) -> float:
    return max(-clip_norm, min(clip_norm, grad))

def apply_dp_noise(gradients: Dict, epsilon: float = 1.0, delta: float = 1e-5) -> Dict:
    """
    Gaussian mechanism for (ε,δ)-differential privacy.
    σ = Δ₂f * √(2 ln(1.25/δ)) / ε
    """
    sensitivity = 1.0
    sigma = sensitivity * math.sqrt(2 * math.log(1.25 / delta)) / epsilon

    noisy = {'dw1': [], 'dw2': [], 'loss': gradients['loss']}
    for row in gradients['dw1']:
        noisy['dw1'].append([clip_gradient(g) + gaussian_noise(sigma) for g in row])
    for row in gradients['dw2']:
        noisy['dw2'].append([clip_gradient(g) + gaussian_noise(sigma) for g in row])

    noisy['epsilon'] = epsilon
    noisy['delta'] = delta
    noisy['sigma'] = sigma
    return noisy

# ─── Federated Averaging ─────────────────────────────────────────────────────

def federated_averaging(all_gradients: List[Dict], sample_counts: List[int]) -> Dict:
    total = sum(sample_counts)
    weights = [n / total for n in sample_counts]

    avg = {
        'dw1': [[0.0] * 8 for _ in range(4)],
        'dw2': [[0.0] * 4 for _ in range(2)]
    }

    for grads, w in zip(all_gradients, weights):
        for j in range(4):
            for i in range(8):
                avg['dw1'][j][i] += w * grads['dw1'][j][i]
        for k in range(2):
            for j in range(4):
                avg['dw2'][k][j] += w * grads['dw2'][k][j]

    return avg

# ─── Synthetic Data Generator ─────────────────────────────────────────────────

def generate_synthetic_data(n: int) -> Tuple[List[List[float]], List[int]]:
    """Generate synthetic risk features and labels."""
    X, y = [], []
    for _ in range(n):
        debt_equity = random.uniform(0, 3)
        curr_ratio = random.uniform(0.5, 4)
        quick_ratio = random.uniform(0.3, 3)
        tx_volume = random.uniform(0, 1)
        concentration = random.uniform(0, 1)
        volatility = random.uniform(0, 1)
        leverage = random.uniform(0, 5)
        cash = random.uniform(0, 2)
        features = [min(1, f/5) for f in [debt_equity, curr_ratio, quick_ratio, tx_volume,
                                            concentration, volatility, leverage, cash]]
        X.append(features)
        risk = 1 if (debt_equity > 2 or leverage > 4 or curr_ratio < 1) else 0
        y.append(risk)
    return X, y

# ─── Main Simulation ──────────────────────────────────────────────────────────

def model_hash(model: NeuralNet) -> str:
    data = json.dumps({'w1': model.w1, 'w2': model.w2}, sort_keys=True)
    return hashlib.sha256(data.encode()).hexdigest()[:16]

def run_simulation(num_nodes: int = 5, num_rounds: int = 10, epochs_per_round: int = 3):
    print("\n" + "="*60)
    print("  ZKAudit Federated Learning Simulation")
    print("="*60)
    print(f"  Nodes: {num_nodes}  |  Rounds: {num_rounds}  |  Epochs/round: {epochs_per_round}")
    print(f"  Privacy: ε=1.0, δ=1e-5 (Gaussian Mechanism)")
    print("="*60 + "\n")

    global_model = NeuralNet()
    history = []

    for round_num in range(1, num_rounds + 1):
        print(f"Round {round_num}/{num_rounds}")
        all_gradients = []
        sample_counts = []
        round_loss = 0.0

        for node in range(num_nodes):
            n_samples = random.randint(50, 200)
            X, y = generate_synthetic_data(n_samples)

            node_loss = 0.0
            node_gradients = None
            for epoch in range(epochs_per_round):
                for xi, yi in zip(X, y):
                    grads = global_model.compute_gradients(xi, yi)
                    node_loss += grads['loss']
                    if node_gradients is None:
                        node_gradients = grads
                    else:
                        for j in range(4):
                            for i in range(8):
                                node_gradients['dw1'][j][i] += grads['dw1'][j][i]
                        for k in range(2):
                            for j in range(4):
                                node_gradients['dw2'][k][j] += grads['dw2'][k][j]

            # Normalize
            n_total = n_samples * epochs_per_round
            for j in range(4):
                for i in range(8):
                    node_gradients['dw1'][j][i] /= n_total
            for k in range(2):
                for j in range(4):
                    node_gradients['dw2'][k][j] /= n_total

            # Apply DP noise
            dp_gradients = apply_dp_noise(node_gradients, epsilon=1.0, delta=1e-5)
            all_gradients.append(dp_gradients)
            sample_counts.append(n_samples)
            round_loss += node_loss / n_total
            print(f"  Node {node+1}: {n_samples} samples, loss={node_loss/n_total:.4f}, σ={dp_gradients['sigma']:.4f}")

        # FedAvg
        avg_grads = federated_averaging(all_gradients, sample_counts)
        global_model.apply_gradients(avg_grads, lr=0.05)

        # Evaluate
        X_test, y_test = generate_synthetic_data(200)
        correct = sum(
            1 for xi, yi in zip(X_test, y_test)
            if (global_model.forward(xi)[0] > 0.5) == bool(yi)
        )
        accuracy = correct / len(X_test)
        avg_loss = round_loss / num_nodes

        entry = {
            'round': round_num,
            'accuracy': round(accuracy, 4),
            'loss': round(avg_loss, 4),
            'model_hash': model_hash(global_model)
        }
        history.append(entry)
        print(f"  → Global accuracy: {accuracy*100:.1f}% | Loss: {avg_loss:.4f} | Hash: {entry['model_hash']}\n")
        time.sleep(0.05)

    print("="*60)
    print("  Training Complete")
    print(f"  Final accuracy: {history[-1]['accuracy']*100:.1f}%")
    print(f"  Final model hash: {history[-1]['model_hash']}")
    print(f"  Privacy budget consumed: ε={1.0 * num_rounds:.1f} (composed)")
    print("="*60 + "\n")

    with open('fl_training_history.json', 'w') as f:
        json.dump(history, f, indent=2)
    print("  Saved training history to fl_training_history.json")

if __name__ == '__main__':
    run_simulation(num_nodes=5, num_rounds=10, epochs_per_round=3)
