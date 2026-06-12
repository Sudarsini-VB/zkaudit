import React, { useState, useEffect } from 'react';
import { Network, Cpu, RefreshCw, Play } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api } from '../utils/api';
import { Card, Badge, Button, SectionHeader, ProgressBar, MonoText } from '../components/UI';

const NODES = [
  { id: 'NODE-FCA-UK', institution: 'Nexus Capital UK', region: 'EU', status: 'ACTIVE', samples: 2847 },
  { id: 'NODE-SEC-US', institution: 'Apex Derivatives LLC', region: 'US', status: 'ACTIVE', samples: 3124 },
  { id: 'NODE-MAS-SG', institution: 'Meridian Singapore', region: 'APAC', status: 'ACTIVE', samples: 1956 },
  { id: 'NODE-BDF-FR', institution: 'Helix Lending SA', region: 'EU', status: 'IDLE', samples: 2200 },
  { id: 'NODE-RBI-IN', institution: 'Quantum Yield India', region: 'APAC', status: 'ACTIVE', samples: 1588 },
];

export default function Federated() {
  const [network, setNetwork] = useState(null);
  const [model, setModel] = useState(null);
  const [training, setTraining] = useState(false);
  const [trainHistory, setTrainHistory] = useState([]);
  const [predFeatures, setPredFeatures] = useState([0.3, 1.6, 1.2, 0.7, 0.2, 0.4, 0.56, 0.8]);
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [n, m] = await Promise.all([api.getNetwork(), api.getModel()]);
      setNetwork(n.network);
      setModel(m.model);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function runTrainingRound() {
    setTraining(true);
    try {
      const res = await api.trainRound({});
      const entry = {
        round: res.trainingRound,
        accuracy: parseFloat((res.globalAccuracy * 100).toFixed(2)),
        loss: parseFloat(res.globalLoss.toFixed(4))
      };
      setTrainHistory(h => [...h, entry].slice(-20));
      await loadData();
    } catch (e) { alert('Training error: ' + e.message); }
    finally { setTraining(false); }
  }

  async function runPrediction() {
    setPredicting(true);
    try {
      const res = await api.predict(predFeatures);
      setPrediction(res.prediction);
    } catch (e) { alert('Predict error: ' + e.message); }
    finally { setPredicting(false); }
  }

  const riskColor = (level) => ({ LOW: 'success', MEDIUM: 'warning', HIGH: 'danger' }[level] || 'muted');

  return (
    <div className="fade-in">
      <SectionHeader title="Federated Learning Network" subtitle="Privacy-preserving collaborative risk model — nodes share gradients, never raw data" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Network stats */}
        <Card title="Network Status" action={
          <button onClick={loadData} style={{ background: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
            <RefreshCw size={12} />
          </button>
        }>
          {loading ? <div className="skeleton" style={{ height: 120 }} /> : network && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Active Nodes</span>
                <span style={{ fontWeight: 600 }}>{network.activeNodes} / {network.totalNodes}</span>
              </div>
              <ProgressBar value={network.activeNodes} max={network.totalNodes} color="var(--accent-success)" />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Training Round</span>
                <Badge color="primary">Round #{network.currentRound}</Badge>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Global Accuracy</span>
                <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>{(network.globalAccuracy * 100).toFixed(2)}%</span>
              </div>
              <ProgressBar value={network.globalAccuracy * 100} color="var(--accent-success)" />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Privacy Budget (ε)</span>
                <span style={{ color: 'var(--accent-warning)', fontWeight: 600 }}>
                  {network.privacyBudget?.epsilon} / consumed {(network.privacyBudget?.consumed * 100).toFixed(0)}%
                </span>
              </div>
              <ProgressBar value={network.privacyBudget?.consumed * 100} color="var(--accent-warning)" />

              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Model Hash: <MonoText>{network.modelHash?.slice(0, 20)}…</MonoText>
              </div>
            </div>
          )}
        </Card>

        {/* Model info */}
        <Card title="Global Model">
          {loading ? <div className="skeleton" style={{ height: 120 }} /> : model && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Badge color="purple">{model.architecture}</Badge>
                <Badge color="muted">DP-SGD</Badge>
                <Badge color="muted">FedAvg</Badge>
                <Badge color="muted">Groth16 Commit</Badge>
              </div>
              <div style={{ fontSize: 12 }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 6 }}>Input Features:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {model.features?.map(f => (
                    <span key={f} style={{ fontSize: 10, padding: '2px 6px', background: 'var(--bg-base)', borderRadius: 4, color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>{f}</span>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, fontSize: 12 }}>
                <div style={{ background: 'var(--bg-base)', borderRadius: 6, padding: '8px 10px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>ACCURACY</div>
                  <div style={{ fontWeight: 700, color: 'var(--accent-success)' }}>{(model.accuracy * 100).toFixed(1)}%</div>
                </div>
                <div style={{ background: 'var(--bg-base)', borderRadius: 6, padding: '8px 10px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>LOSS</div>
                  <div style={{ fontWeight: 700, color: 'var(--accent-danger)' }}>{model.loss?.toFixed(4)}</div>
                </div>
                <div style={{ background: 'var(--bg-base)', borderRadius: 6, padding: '8px 10px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>ROUND</div>
                  <div style={{ fontWeight: 700 }}>#{model.round}</div>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, marginBottom: 16 }}>
        {/* Training chart */}
        <Card title="Training History" action={
          <Button onClick={runTrainingRound} loading={training} size="sm">
            <Play size={12} /> Run Round
          </Button>
        }>
          {trainHistory.length === 0 ? (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              Click "Run Round" to start federated training
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={trainHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="round" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} label={{ value: 'Round', position: 'insideBottom', fill: 'var(--text-muted)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="var(--accent-success)" strokeWidth={2} dot={{ r: 4, fill: 'var(--accent-success)' }} />
                <Line type="monotone" dataKey="loss" name="Loss" stroke="var(--accent-danger)" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Prediction */}
        <Card title="Risk Prediction">
          <div style={{ marginBottom: 12, fontSize: 12, color: 'var(--text-muted)' }}>
            8 normalized features (0–1):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
            {['debt/eq', 'curr.ratio', 'quick', 'tx_vol', 'conc.', 'mkt.vol', 'leverage', 'cash'].map((label, i) => (
              <div key={i}>
                <label style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>{label}</label>
                <input type="number" min="0" max="1" step="0.01" value={predFeatures[i]}
                  onChange={e => setPredFeatures(f => { const n = [...f]; n[i] = parseFloat(e.target.value) || 0; return n; })}
                  style={{ width: '100%', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 4, padding: '5px 8px', color: 'var(--text-primary)', fontSize: 12 }}
                />
              </div>
            ))}
          </div>
          <Button onClick={runPrediction} loading={predicting} style={{ width: '100%', justifyContent: 'center' }} size="sm">
            <Cpu size={13} /> Predict Risk
          </Button>
          {prediction && (
            <div style={{ marginTop: 14, padding: 12, background: 'var(--bg-base)', borderRadius: 'var(--radius)' }} className="fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Risk Score</span>
                <strong>{(prediction.riskScore * 100).toFixed(1)}%</strong>
              </div>
              <ProgressBar value={prediction.riskScore * 100} color={prediction.riskLevel === 'LOW' ? 'var(--accent-success)' : prediction.riskLevel === 'MEDIUM' ? 'var(--accent-warning)' : 'var(--accent-danger)'} />
              <div style={{ marginTop: 8, display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
                <Badge color={riskColor(prediction.riskLevel)}>{prediction.riskLevel} RISK</Badge>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Confidence {(prediction.confidence * 100).toFixed(0)}%</span>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Node registry */}
      <Card title="Participating Nodes">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Node ID', 'Institution', 'Region', 'Status', 'Local Samples', 'Privacy'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 500, fontSize: 11, textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NODES.map(n => (
              <tr key={n.id} style={{ borderBottom: '1px solid var(--border)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <td style={{ padding: '10px 12px' }}><MonoText>{n.id}</MonoText></td>
                <td style={{ padding: '10px 12px', fontWeight: 500 }}>{n.institution}</td>
                <td style={{ padding: '10px 12px' }}><Badge color="muted">{n.region}</Badge></td>
                <td style={{ padding: '10px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {n.status === 'ACTIVE' && <span className="live-dot" style={{ width: 7, height: 7 }} />}
                    <Badge color={n.status === 'ACTIVE' ? 'success' : 'muted'}>{n.status}</Badge>
                  </div>
                </td>
                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{n.samples.toLocaleString()}</td>
                <td style={{ padding: '10px 12px' }}><Badge color="purple">ε=1.0 δ=1e-5</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function riskColor(level) {
  return { LOW: 'success', MEDIUM: 'warning', HIGH: 'danger' }[level] || 'muted';
}
