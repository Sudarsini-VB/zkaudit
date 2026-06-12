import React, { useState } from 'react';
import { Shield, Network, RefreshCw, Lock, Eye, Zap } from 'lucide-react';
import { Card, SectionHeader, Badge } from '../components/UI';

const SECTIONS = [
  {
    icon: Shield, color: '#00e5ff', title: 'Zero-Knowledge Proofs (ZKPs)',
    content: [
      { q: 'What is a ZK Proof?', a: 'A zero-knowledge proof is a cryptographic method where one party (the prover) can prove to another (the verifier) that a statement is true, without revealing any information beyond the validity of the statement itself. E.g.: "My assets exceed my liabilities by at least 20%" — without revealing what those assets or liabilities are.' },
      { q: 'What circuit system is used?', a: 'ZKAudit uses Groth16 zkSNARKs on the BN254 (Baby Jubjub) elliptic curve. This provides O(1) proof size and constant-time verification regardless of computation complexity. In production, circuits are written in Circom and compiled with snarkjs.' },
      { q: 'What are Pedersen Commitments?', a: 'A cryptographic commitment scheme where C = v·G + r·H. The prover commits to a value v with a random blinding factor r. The commitment is binding (cannot change v after commit) and hiding (reveals nothing about v). Used to commit to financial values before the ZK proof is generated.' },
      { q: 'What is a public signal?', a: 'Public signals are the outputs of a ZK circuit that are shared with the verifier. They contain only commitment hashes and bounds checks — never raw values. The verifier can confirm the proof is valid against these signals without learning anything about the private inputs.' },
    ]
  },
  {
    icon: Network, color: '#7c3aed', title: 'Federated Learning',
    content: [
      { q: 'How does Federated Learning work here?', a: 'Each participating institution trains a local risk model on their own private data. They compute gradients (model updates) locally and send only those gradients — not the data — to the aggregation server. The server runs Federated Averaging (FedAvg) to update the global model. No institution ever sees another\'s data.' },
      { q: 'What is Differential Privacy?', a: 'Before sharing gradients, each node adds calibrated Gaussian noise with parameters ε=1.0, δ=1e-5. This guarantees (ε,δ)-differential privacy: even if an adversary intercepts all gradients, they cannot reconstruct any individual data point with meaningful probability.' },
      { q: 'What does the risk model predict?', a: 'The federated model takes 8 normalized financial features (debt-to-equity ratio, current ratio, quick ratio, transaction volume, counterparty concentration, market volatility exposure, leverage ratio, and cash reserves) and outputs a risk score between 0 and 1, with level classification LOW/MEDIUM/HIGH.' },
    ]
  },
  {
    icon: RefreshCw, color: '#10b981', title: 'Continuous Auditing (Anti-Window Dressing)',
    content: [
      { q: 'What is window dressing?', a: 'Window dressing is when a company temporarily improves its financial metrics (e.g., pays down debt, moves assets) right before an audit date to appear more solvent, then reverses the changes after. Traditional point-in-time audits cannot detect this.' },
      { q: 'How does ZKAudit prevent it?', a: 'ZKAudit records cryptographic commitments every few minutes. These commitments are chained into a Merkle tree accumulator over rolling 30-day windows. To pass a continuous audit, the entity must prove all historical commitments are valid — not just the current moment. Any retroactive manipulation would invalidate the Merkle root.' },
      { q: 'Anomaly detection mechanism?', a: 'The monitor computes a Z-score on rolling solvency ratios. If a data point deviates more than 2.5 standard deviations from the recent mean, an alert is triggered. Deviations beyond 3.5σ are flagged as potential window dressing with a CRITICAL severity.' },
    ]
  },
  {
    icon: Lock, color: '#f59e0b', title: 'Compliance & Privacy',
    content: [
      { q: 'What financial rules does the compliance circuit enforce?', a: 'The AML_FATF_2024 ruleset checks: transactions above $10,000 require KYC verification; counterparty screening against OFAC/EU sanctions lists (via commitment hashes); and aggregate transaction pattern analysis. All checks produce ZK proofs — the auditor sees pass/fail, not the underlying transaction data.' },
      { q: 'Are user identities revealed to auditors?', a: 'No. Counterparty identities are stored as hash nullifiers inside the ZK circuit. The auditor can verify that all counterparties were screened and cleared without ever learning who they are. The nullifier set prevents double-spending of identity proofs.' },
      { q: 'Who can deploy this?', a: 'This system is designed for DeFi protocols, centralized exchanges, hedge funds, and fintech companies that must comply with AML/KYC/Basel III requirements while protecting proprietary trading strategies and client data privacy.' },
    ]
  },
];

export default function Docs() {
  const [open, setOpen] = useState({});

  function toggle(sIdx, qIdx) {
    const key = `${sIdx}-${qIdx}`;
    setOpen(o => ({ ...o, [key]: !o[key] }));
  }

  return (
    <div className="fade-in">
      <SectionHeader title="How It Works" subtitle="Technical deep-dive into ZKAudit's privacy-preserving architecture" />

      {/* Architecture overview */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ textAlign: 'center', padding: '10px 0 20px' }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>System Architecture</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, flexWrap: 'wrap' }}>
            {[
              { label: 'Business / DeFi Protocol', sub: 'Private financial data', color: '#1e3a5f', icon: '🏦' },
              { arrow: true },
              { label: 'ZKP Proving System', sub: 'Groth16 · BN254 · Circom', color: '#1a2a4a', icon: '🔐' },
              { arrow: true },
              { label: 'Regulator / Auditor', sub: 'Sees: proof ✓ or ✗ only', color: '#1a3a2a', icon: '⚖️' },
            ].map((item, i) =>
              item.arrow ? (
                <div key={i} style={{ color: 'var(--accent-primary)', fontSize: 20, margin: '0 8px' }}>→</div>
              ) : (
                <div key={i} style={{
                  background: item.color, border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)', padding: '16px 24px', textAlign: 'center', minWidth: 180
                }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{item.icon}</div>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3 }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.sub}</div>
                </div>
              )
            )}
          </div>
          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
            {['ZK Solvency Proof', 'ZK Compliance Proof', 'ZK Risk Proof', 'Rolling Window Proof', 'FL Risk Score'].map(t => (
              <Badge key={t} color="primary">{t}</Badge>
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--accent-success)' }}>
            ✓ Raw data never leaves the business. Auditors verify cryptographic proofs only.
          </div>
        </div>
      </Card>

      {/* FAQ sections */}
      {SECTIONS.map((section, sIdx) => {
        const Icon = section.icon;
        return (
          <Card key={sIdx} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: section.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={section.color} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>{section.title}</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {section.content.map((item, qIdx) => {
                const key = `${sIdx}-${qIdx}`;
                const isOpen = open[key];
                return (
                  <div key={qIdx} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                    <button onClick={() => toggle(sIdx, qIdx)} style={{
                      width: '100%', padding: '12px 16px', background: isOpen ? 'var(--bg-card-hover)' : 'transparent',
                      color: 'var(--text-primary)', fontSize: 14, fontWeight: 500, textAlign: 'left',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer'
                    }}>
                      {item.q}
                      <span style={{ color: 'var(--text-muted)', fontSize: 18, transition: 'transform 0.2s', transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}>+</span>
                    </button>
                    {isOpen && (
                      <div style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, borderTop: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)' }} className="fade-in">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}

      {/* Tech stack */}
      <Card title="Technology Stack">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {[
            { label: 'ZK Proving', items: ['Groth16 zkSNARKs', 'BN254 curve', 'Pedersen commitments', 'Merkle accumulators'] },
            { label: 'Federated AI', items: ['FedAvg aggregation', 'Gaussian DP (ε=1.0)', 'SGD local training', 'On-chain model hash'] },
            { label: 'Infrastructure', items: ['Node.js backend API', 'React dashboard', 'Solidity contracts', 'Continuous monitoring'] },
          ].map(({ label, items }) => (
            <div key={label} style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
              {items.map(i => (
                <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '3px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ color: 'var(--accent-success)' }}>›</span> {i}
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
