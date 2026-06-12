# ZKAudit — Decentralized, Privacy-Preserving AI Auditing for DeFi

## Overview
ZKAudit is a continuous, real-time financial auditing protocol that combines Zero-Knowledge Proofs (ZKPs) with Federated Learning to let businesses prove solvency and compliance without exposing sensitive data.

## Architecture
- **Frontend**: React + Vite dashboard for businesses & auditors
- **Backend**: Node.js/Express API server
- **ZKP Engine**: Simulated ZK proof generation/verification (snarkjs-style)
- **Smart Contracts**: Solidity contracts (ABI + mock deployment)
- **Federated Learning**: Python-based FL simulation for risk modeling

## Quick Start
```bash
# Install & run backend
cd backend && npm install && npm start

# Install & run frontend  
cd frontend && npm install && npm run dev
```

## Key Features
1. Real-time solvency proofs (not snapshots)
2. ZK-based compliance verification
3. Federated risk model training
4. Anti-window-dressing continuous monitoring
5. Multi-party smart contract auditing
