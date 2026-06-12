import React from 'react';
import {
  LayoutDashboard, Shield, FileCheck, Network,
  AlertTriangle, BookOpen, ChevronRight, Zap
} from 'lucide-react';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'proofs', label: 'ZK Proofs', icon: Shield },
  { id: 'audits', label: 'Audit Sessions', icon: FileCheck },
  { id: 'federated', label: 'Federated AI', icon: Network },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
  { id: 'docs', label: 'How It Works', icon: BookOpen },
];

export default function Sidebar({ active, onChange }) {
  return (
    <aside style={{
      width: 220, flexShrink: 0,
      background: 'var(--bg-surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Zap size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.3px' }}>ZKAudit</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>PRIVACY-PRESERVING</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
        {NAV.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button key={id} onClick={() => onChange(id)} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 20px', background: isActive ? 'rgba(0,229,255,0.07)' : 'transparent',
              color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
              borderLeft: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
              fontSize: 14, fontWeight: isActive ? 600 : 400,
              transition: 'all 0.15s', textAlign: 'left', cursor: 'pointer'
            }}>
              <Icon size={16} />
              <span style={{ flex: 1 }}>{label}</span>
              {isActive && <ChevronRight size={12} />}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="live-dot" />
          <span style={{ fontSize: 12, color: 'var(--accent-success)' }}>System Operational</span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Groth16 · BN254 · FedAvg
        </div>
      </div>
    </aside>
  );
}
