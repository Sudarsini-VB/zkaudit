import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, CheckCircle, Clock } from 'lucide-react';
import { api } from '../utils/api';
import { Card, Badge, SectionHeader, Button } from '../components/UI';

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getAlerts();
      setAlerts(res.alerts || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const severityColor = s => ({ CRITICAL: 'danger', WARNING: 'warning' }[s] || 'muted');

  return (
    <div className="fade-in">
      <SectionHeader title="Alerts & Anomalies" subtitle="Automated detection of suspicious activity, window dressing attempts, and compliance violations" />

      <Card title={`${alerts.length} Active Alerts`} action={
        <Button onClick={load} size="sm" variant="ghost"><RefreshCw size={12} /> Refresh</Button>
      }>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 70 }} />)}
          </div>
        ) : alerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <CheckCircle size={32} color="var(--accent-success)" style={{ marginBottom: 12 }} />
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>All Clear</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              No anomalies detected. Generate proofs to trigger monitoring.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {alerts.map(a => (
              <div key={a.id} style={{
                background: a.severity === 'CRITICAL' ? 'rgba(239,68,68,0.05)' : 'rgba(245,158,11,0.05)',
                border: `1px solid ${a.severity === 'CRITICAL' ? 'rgba(239,68,68,0.25)' : 'rgba(245,158,11,0.2)'}`,
                borderRadius: 'var(--radius-lg)', padding: '14px 18px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <AlertTriangle size={16} color={a.severity === 'CRITICAL' ? 'var(--accent-danger)' : 'var(--accent-warning)'} />
                  <Badge color={severityColor(a.severity)}>{a.severity}</Badge>
                  <Badge color="muted">{a.type}</Badge>
                  {a.potentialWindowDressing && <Badge color="danger">⚠ Window Dressing</Badge>}
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={10} /> {timeAgo(a.timestamp)}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 4 }}>{a.message}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Entity: {a.entityId} · Z-Score: {a.zScore}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
