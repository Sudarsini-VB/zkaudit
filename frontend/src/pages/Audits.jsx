import React, { useState, useEffect } from 'react';
import { FileCheck, Play, CheckCircle, Clock, RefreshCw } from 'lucide-react';
import { api } from '../utils/api';
import { Card, Badge, Button, SectionHeader, MonoText } from '../components/UI';

function statusColor(s) {
  return { COMPLETE: 'success', PENDING: 'warning', PROOFS_SUBMITTED: 'purple', FAILED: 'danger' }[s] || 'muted';
}

export default function Audits() {
  const [audits, setAudits] = useState([]);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [responding, setResponding] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    auditorId: 'AUDITOR-FCA-001',
    entityId: 'ENT-001',
    auditType: 'FULL'
  });

  useEffect(() => { loadAudits(); }, []);

  async function loadAudits() {
    try {
      const res = await api.getAudits();
      setAudits(res.sessions || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function createSession() {
    setCreating(true);
    setResult(null);
    try {
      const res = await api.startAudit(form);
      setSelected(res);
      await loadAudits();
    } catch (e) { alert('Error: ' + e.message); }
    finally { setCreating(false); }
  }

  async function runAudit() {
    if (!selected?.sessionId) return;
    setResponding(true);
    setResult(null);
    try {
      const res = await api.respondAudit(selected.sessionId, {
        entityData: { assets: 8500000, liabilities: 4200000, txCount: 200, liquidityRatio: 1.72, leverageRatio: 2.9, var: 0.019 }
      });
      setResult(res);
      await loadAudits();
    } catch (e) { alert('Error: ' + e.message); }
    finally { setResponding(false); }
  }

  const inp = (label, key, opts = {}) => (
    <div style={{ marginBottom: 12 }}>
      <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>{label}</label>
      {opts.select ? (
        <select value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
          style={{ width: '100%', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13 }}>
          {opts.select.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input type="text" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
          style={{ width: '100%', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '8px 12px', color: 'var(--text-primary)', fontSize: 13 }} />
      )}
    </div>
  );

  return (
    <div className="fade-in">
      <SectionHeader title="Audit Sessions" subtitle="Start a cryptographic audit session — verify compliance without accessing raw data" />

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
        {/* New session */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card title="New Audit Session">
            {inp('Auditor ID', 'auditorId')}
            {inp('Entity ID', 'entityId')}
            {inp('Audit Type', 'auditType', { select: ['FULL', 'SOLVENCY_ONLY', 'COMPLIANCE_ONLY', 'RISK_ONLY'] })}
            <Button onClick={createSession} loading={creating} style={{ width: '100%', justifyContent: 'center' }}>
              <FileCheck size={14} /> Create Session
            </Button>
          </Card>

          {selected && !result && (
            <Card title="Run Audit" style={{ animation: 'fadeIn 0.3s ease' }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Session ID</div>
                <MonoText>{selected.sessionId}</MonoText>
              </div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Challenge</div>
                <MonoText>{selected.challenge?.slice(0, 32)}…</MonoText>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.6, background: 'var(--bg-base)', padding: '8px 12px', borderRadius: 6 }}>
                Entity will now generate ZK proofs in response to the challenge. No raw financial data leaves their system.
              </div>
              <Button onClick={runAudit} loading={responding} style={{ width: '100%', justifyContent: 'center' }}>
                <Play size={14} /> Generate & Verify Proofs
              </Button>
            </Card>
          )}
        </div>

        {/* Result / History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {result && (
            <Card title="Audit Result" style={{ animation: 'fadeIn 0.3s ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <CheckCircle size={20} color={result.overallResult === 'PASSED' ? 'var(--accent-success)' : 'var(--accent-danger)'} />
                <span style={{ fontWeight: 700, fontSize: 18, color: result.overallResult === 'PASSED' ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                  {result.overallResult}
                </span>
                <Badge color={result.overallResult === 'PASSED' ? 'success' : 'danger'}>{result.sessionId}</Badge>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 16 }}>
                {/* Solvency */}
                <div style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Solvency</div>
                  <Badge color={result.summary?.solvency?.verified ? 'success' : 'danger'}>
                    {result.summary?.solvency?.verified ? '✓ Verified' : '✗ Failed'}
                  </Badge>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                    Ratio: {result.summary?.solvency?.ratio}
                  </div>
                </div>

                {/* Compliance */}
                <div style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Compliance</div>
                  <Badge color={result.summary?.compliance?.verified ? 'success' : 'danger'}>
                    {result.summary?.compliance?.verified ? '✓ Verified' : '✗ Failed'}
                  </Badge>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                    Violations: {result.summary?.compliance?.violations}
                  </div>
                </div>

                {/* Risk */}
                <div style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Risk Metrics</div>
                  <Badge color={result.summary?.riskMetrics?.verified ? 'success' : 'danger'}>
                    {result.summary?.riskMetrics?.verified ? '✓ Verified' : '✗ Failed'}
                  </Badge>
                  {result.summary?.riskMetrics?.checks && (
                    <div style={{ marginTop: 6, fontSize: 11 }}>
                      {Object.entries(result.summary.riskMetrics.checks).map(([k, v]) => (
                        <div key={k} style={{ color: v.passed ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                          {v.passed ? '✓' : '✗'} {k} {v.bound}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Continuous */}
                <div style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Continuous Audit</div>
                  <Badge color={result.summary?.continuousAudit?.verified ? 'success' : 'warning'}>
                    {result.summary?.continuousAudit?.verified ? '✓ Anti-WD Verified' : '⚠ Incomplete'}
                  </Badge>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                    {result.summary?.continuousAudit?.windowDays} day rolling window
                  </div>
                </div>
              </div>

              {/* AI Risk Score */}
              {result.summary?.aiRiskScore && (
                <div style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius)', padding: 14, marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>AI Risk Assessment (Federated Model)</div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                    <div>Score: <strong>{(result.summary.aiRiskScore.riskScore * 100).toFixed(1)}%</strong></div>
                    <div>Level: <Badge color={{ LOW: 'success', MEDIUM: 'warning', HIGH: 'danger' }[result.summary.aiRiskScore.riskLevel]}>{result.summary.aiRiskScore.riskLevel}</Badge></div>
                    <div>Confidence: <strong>{(result.summary.aiRiskScore.confidence * 100).toFixed(1)}%</strong></div>
                  </div>
                </div>
              )}

              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>{result.message}</div>
            </Card>
          )}

          {/* History */}
          <Card title="Audit History" action={
            <button onClick={loadAudits} style={{ background: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
              <RefreshCw size={12} /> Refresh
            </button>
          }>
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 60 }} />)}
              </div>
            ) : audits.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '24px 0' }}>
                No audit sessions yet. Create one above.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflowY: 'auto' }}>
                {audits.map(a => (
                  <div key={a.sessionId} style={{
                    background: 'var(--bg-base)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)', padding: '12px 14px',
                    display: 'flex', alignItems: 'center', gap: 12
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>{a.sessionId}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Entity: {a.entityId} · Auditor: {a.auditorId}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                      <Badge color={statusColor(a.status)}>{a.status}</Badge>
                      {a.overallResult && <Badge color={a.overallResult === 'PASSED' ? 'success' : 'danger'}>{a.overallResult}</Badge>}
                    </div>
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
