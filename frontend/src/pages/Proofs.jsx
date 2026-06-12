import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, XCircle, RefreshCw, Eye } from 'lucide-react';
import { api } from '../utils/api';
import { Card, Badge, Button, SectionHeader, MonoText } from '../components/UI';

const FORM_DEFAULTS = {
  entityId: 'ENT-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
  assets: 8500000,
  liabilities: 4200000,
  threshold: 1.2,
  txCount: 150,
  valueAtRisk: 0.019,
  liquidityRatio: 1.72,
  leverageRatio: 2.9
};

export default function Proofs() {
  const [proofs, setProofs] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(FORM_DEFAULTS);
  const [generating, setGenerating] = useState(null);
  const [verifying, setVerifying] = useState(null);
  const [activeTab, setActiveTab] = useState('solvency');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadProofs(); }, []);

  async function loadProofs() {
    try {
      const res = await api.getProofs();
      setProofs(res.proofs || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function generate(type) {
    setGenerating(type);
    try {
      let res;
      if (type === 'solvency') {
        res = await api.generateSolvency({ entityId: form.entityId, assets: form.assets, liabilities: form.liabilities, threshold: form.threshold });
      } else if (type === 'compliance') {
        res = await api.generateCompliance({
          entityId: form.entityId,
          transactions: Array.from({ length: form.txCount }, (_, i) => ({
            id: 'tx_' + i, amount: Math.random() * 50000, kycVerified: Math.random() > 0.04
          })),
          ruleset: 'AML_FATF_2024'
        });
      } else {
        res = await api.generateRisk({ entityId: form.entityId, valueAtRisk: form.valueAtRisk, liquidityRatio: form.liquidityRatio, leverageRatio: form.leverageRatio });
      }
      setSelected(res.proof);
      await loadProofs();
    } catch (e) { alert('Error: ' + e.message); }
    finally { setGenerating(null); }
  }

  async function verify(proofId) {
    setVerifying(proofId);
    try {
      const res = await api.verifyProof(proofId);
      alert(`Proof ${proofId}\n\nValid: ${res.valid}\nOn-chain TX: ${res.onChainTx}\nGas: ${res.gasEstimate?.toLocaleString()}`);
    } catch (e) { alert('Verify error: ' + e.message); }
    finally { setVerifying(null); }
  }

  const inp = (label, key, opts = {}) => (
    <div style={{ marginBottom: 12 }}>
      <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>{label}</label>
      <input
        type={opts.type || 'number'} value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: opts.type === 'text' ? e.target.value : parseFloat(e.target.value) }))}
        style={{
          width: '100%', background: 'var(--bg-base)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: '8px 12px', color: 'var(--text-primary)',
          fontSize: 13, outline: 'none'
        }}
      />
    </div>
  );

  const tabs = ['solvency', 'compliance', 'risk'];
  const proofColor = v => v ? 'success' : 'danger';

  return (
    <div className="fade-in">
      <SectionHeader title="ZK Proof Generator" subtitle="Generate and verify zero-knowledge proofs for financial compliance" />

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20 }}>
        {/* Generator Panel */}
        <div>
          <Card title="Generate Proof">
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 4 }}>
              {tabs.map(t => (
                <button key={t} onClick={() => setActiveTab(t)} style={{
                  flex: 1, padding: '7px 0', borderRadius: 6, fontSize: 12, fontWeight: 500,
                  background: activeTab === t ? 'var(--bg-card)' : 'transparent',
                  color: activeTab === t ? 'var(--accent-primary)' : 'var(--text-muted)',
                  border: activeTab === t ? '1px solid var(--border)' : '1px solid transparent',
                  textTransform: 'capitalize', cursor: 'pointer', transition: 'all 0.15s'
                }}>{t}</button>
              ))}
            </div>

            {inp('Entity ID', 'entityId', { type: 'text' })}

            {activeTab === 'solvency' && (<>
              {inp('Total Assets ($)', 'assets')}
              {inp('Total Liabilities ($)', 'liabilities')}
              {inp('Solvency Threshold', 'threshold')}
            </>)}

            {activeTab === 'compliance' && (<>
              {inp('Transaction Count', 'txCount')}
              <div style={{ padding: '8px 12px', background: 'var(--bg-base)', borderRadius: 'var(--radius)', fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                Ruleset: AML_FATF_2024 (auto-applied)
              </div>
            </>)}

            {activeTab === 'risk' && (<>
              {inp('Value at Risk (0-1)', 'valueAtRisk')}
              {inp('Liquidity Ratio', 'liquidityRatio')}
              {inp('Leverage Ratio', 'leverageRatio')}
            </>)}

            <Button onClick={() => generate(activeTab)} loading={generating === activeTab} style={{ width: '100%', justifyContent: 'center' }}>
              <Shield size={14} />
              Generate {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Proof
            </Button>
          </Card>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Selected proof detail */}
          {selected && (
            <Card title={`Proof Detail — ${selected.proofId}`} style={{ animation: 'fadeIn 0.3s ease' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                <Badge color={proofColor(selected.verified)}>{selected.verified ? '✓ VERIFIED' : '✗ FAILED'}</Badge>
                <Badge color="purple">{selected.type}</Badge>
                <Badge color="muted">{selected.proof?.protocol?.toUpperCase()} · {selected.proof?.curve?.toUpperCase()}</Badge>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16, fontSize: 13 }}>
                {selected.metadata && Object.entries(selected.metadata).map(([k, v]) => (
                  typeof v === 'object' ? null : (
                    <div key={k}>
                      <div style={{ color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase', marginBottom: 2 }}>{k.replace(/([A-Z])/g, ' $1')}</div>
                      <MonoText>{String(v)}</MonoText>
                    </div>
                  )
                )).filter(Boolean)}
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 6, textTransform: 'uppercase' }}>Public Signals (commitment hashes)</div>
                {selected.publicSignals?.map((s, i) => (
                  <div key={i} style={{ marginBottom: 4 }}><MonoText>{s}</MonoText></div>
                ))}
              </div>
              <Button onClick={() => verify(selected.proofId)} loading={verifying === selected.proofId} size="sm" variant="secondary">
                <CheckCircle size={13} /> Verify On-Chain
              </Button>
            </Card>
          )}

          {/* Proof history */}
          <Card title="Proof History" action={
            <button onClick={loadProofs} style={{ background: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
              <RefreshCw size={12} /> Refresh
            </button>
          }>
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 52 }} />)}
              </div>
            ) : proofs.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '24px 0' }}>
                No proofs yet. Generate your first proof above.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflowY: 'auto' }}>
                {proofs.map(p => (
                  <div key={p.proofId} onClick={() => setSelected(p)} style={{
                    background: selected?.proofId === p.proofId ? 'var(--bg-card-hover)' : 'var(--bg-base)',
                    border: `1px solid ${selected?.proofId === p.proofId ? 'var(--accent-primary)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius)', padding: '10px 14px',
                    cursor: 'pointer', transition: 'all 0.15s',
                    display: 'flex', alignItems: 'center', gap: 10
                  }}>
                    {p.verified
                      ? <CheckCircle size={15} color="var(--accent-success)" />
                      : <XCircle size={15} color="var(--accent-danger)" />}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{p.proofId}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.type} · {p.metadata?.provingTime}</div>
                    </div>
                    <Badge color={proofColor(p.verified)}>{p.verified ? 'PASS' : 'FAIL'}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
