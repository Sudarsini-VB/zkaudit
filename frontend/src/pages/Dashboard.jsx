import React, { useEffect, useState } from 'react';
import { Shield, FileCheck, Network, AlertTriangle, Activity, CheckCircle, Clock } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid } from 'recharts';
import { api } from '../utils/api';
import { StatCard, Badge, Card, Button, Spinner } from '../components/UI';

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-surface)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '10px 14px', fontSize: 12
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, display: 'flex', gap: 8 }}>
          <span>{p.name}:</span><strong>{typeof p.value === 'number' ? p.value.toFixed(3) : p.value}</strong>
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [entities, setEntities] = useState([]);
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  async function loadData() {
    try {
      const [ov, mt, en] = await Promise.all([api.getOverview(), api.getMetrics(30), api.getEntities()]);
      setOverview(ov.overview);
      setMetrics(mt.metrics);
      setEntities(en.entities);
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  }

  async function runSimulation() {
    setSimulating(true);
    setSimResult(null);
    try {
      const res = await api.simulate();
      setSimResult(res.simulation);
    } catch (e) {
      alert('Simulation failed: ' + e.message);
    } finally {
      setSimulating(false);
    }
  }

  const riskColor = (level) => ({ LOW: 'success', MEDIUM: 'warning', HIGH: 'danger' }[level] || 'muted');

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Protocol Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            Real-time ZK audit status across all monitored DeFi entities
          </p>
        </div>
        <Button onClick={runSimulation} loading={simulating} size="md">
          {simulating ? 'Running Simulation…' : '▶ Run Full Simulation'}
        </Button>
      </div>

      {/* Simulation Result */}
      {simResult && (
        <div style={{
          background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: 'var(--radius-lg)', padding: '16px 20px', marginBottom: 24
        }} className="fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <CheckCircle size={18} color="var(--accent-success)" />
            <span style={{ fontWeight: 600, color: 'var(--accent-success)' }}>
              Simulation Complete — All {simResult.proofs.length} ZK Proofs Verified
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {simResult.proofs.map(p => (
              <div key={p.proofId} style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                <Badge color="success">{p.type}</Badge>
                <span style={{ marginLeft: 4, fontFamily: 'var(--font-mono)' }}>{p.proofId}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
            Zero raw financial data disclosed. Auditors verified cryptographic proofs only.
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Proofs Generated" value={overview?.totalProofsGenerated ?? '—'} sub="All time" icon={Shield} loading={loading} />
        <StatCard title="Proofs Verified" value={overview?.totalProofsVerified ?? '—'} sub="Cryptographically valid" icon={CheckCircle} color="var(--accent-success)" loading={loading} />
        <StatCard title="Active Entities" value={overview?.activeEntities ?? '—'} sub={`${overview?.activeAudits ?? 0} audits in progress`} icon={FileCheck} color="var(--accent-secondary)" loading={loading} />
        <StatCard title="Open Alerts" value={overview?.alertCount ?? '—'} sub={`${overview?.criticalAlerts ?? 0} critical`} icon={AlertTriangle} color={overview?.criticalAlerts > 0 ? 'var(--accent-danger)' : 'var(--accent-warning)'} loading={loading} />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <Card title="Proof Volume (30 days)">
          {metrics ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={metrics.proofVolume}>
                <defs>
                  <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00e5ff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="solvency" name="Solvency" stroke="#00e5ff" fill="url(#gS)" strokeWidth={2} />
                <Area type="monotone" dataKey="compliance" name="Compliance" stroke="#7c3aed" fill="url(#gC)" strokeWidth={2} />
                <Area type="monotone" dataKey="risk" name="Risk" stroke="#f59e0b" fill="none" strokeWidth={1.5} strokeDasharray="4 2" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <div className="skeleton" style={{ height: 200 }} />}
        </Card>

        <Card title="FL Model Accuracy">
          {metrics ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={metrics.accuracyHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                <YAxis domain={[0.5, 1]} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke="var(--accent-success)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="loss" name="Loss" stroke="var(--accent-danger)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          ) : <div className="skeleton" style={{ height: 200 }} />}
        </Card>
      </div>

      {/* Entities table */}
      <Card title="Monitored Entities">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Entity', 'Type', 'Risk Level', 'Solvency', 'Compliance', 'Last Proof'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 500, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entities.map(e => (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={ev => ev.currentTarget.style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 600 }}>{e.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{e.id}</div>
                  </td>
                  <td style={{ padding: '12px' }}><Badge color="muted">{e.type}</Badge></td>
                  <td style={{ padding: '12px' }}><Badge color={riskColor(e.riskLevel)}>{e.riskLevel}</Badge></td>
                  <td style={{ padding: '12px' }}>
                    {e.solvencyVerified
                      ? <span style={{ color: 'var(--accent-success)', fontSize: 12 }}>✓ Verified</span>
                      : <span style={{ color: 'var(--accent-danger)', fontSize: 12 }}>✗ Failed</span>}
                  </td>
                  <td style={{ padding: '12px' }}>
                    {e.complianceVerified
                      ? <span style={{ color: 'var(--accent-success)', fontSize: 12 }}>✓ Verified</span>
                      : <span style={{ color: 'var(--accent-danger)', fontSize: 12 }}>✗ Failed</span>}
                  </td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', fontSize: 12 }}>
                    <Clock size={11} style={{ marginRight: 4 }} />
                    {timeAgo(e.lastProof)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* System health */}
      {overview && (
        <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {Object.entries(overview.systemHealth).map(([k, v]) => (
            <div key={k} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 6, padding: '6px 12px', fontSize: 12
            }}>
              <span className="live-dot" style={{ width: 6, height: 6 }} />
              <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{k.replace(/([A-Z])/g, ' $1').trim()}</span>
              <Badge color="success">{v}</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
