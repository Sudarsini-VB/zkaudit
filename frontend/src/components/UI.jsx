import React from 'react';

export function StatCard({ title, value, sub, icon: Icon, color = 'var(--accent-primary)', loading }) {
  if (loading) return (
    <div className="skeleton" style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />
  );
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)', padding: '20px',
      display: 'flex', flexDirection: 'column', gap: 8,
      transition: 'border-color 0.2s', cursor: 'default'
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-light)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{title}</span>
        {Icon && <Icon size={16} color={color} />}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sub}</div>}
    </div>
  );
}

export function Badge({ children, color = 'primary' }) {
  const colors = {
    primary: { bg: 'rgba(0,229,255,0.1)', text: 'var(--accent-primary)', border: 'rgba(0,229,255,0.25)' },
    success: { bg: 'rgba(16,185,129,0.1)', text: 'var(--accent-success)', border: 'rgba(16,185,129,0.25)' },
    warning: { bg: 'rgba(245,158,11,0.1)', text: 'var(--accent-warning)', border: 'rgba(245,158,11,0.25)' },
    danger: { bg: 'rgba(239,68,68,0.1)', text: 'var(--accent-danger)', border: 'rgba(239,68,68,0.25)' },
    muted: { bg: 'rgba(75,101,128,0.15)', text: 'var(--text-muted)', border: 'rgba(75,101,128,0.3)' },
    purple: { bg: 'rgba(124,58,237,0.15)', text: '#a78bfa', border: 'rgba(124,58,237,0.3)' },
  };
  const c = colors[color] || colors.primary;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 600,
      background: c.bg, color: c.text,
      border: `1px solid ${c.border}`,
      letterSpacing: '0.3px'
    }}>{children}</span>
  );
}

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled, loading, style }) {
  const variants = {
    primary: { background: 'linear-gradient(135deg, var(--accent-primary), #0099cc)', color: '#000', fontWeight: 600 },
    secondary: { background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)' },
    danger: { background: 'rgba(239,68,68,0.15)', color: 'var(--accent-danger)', border: '1px solid rgba(239,68,68,0.3)' },
    ghost: { background: 'transparent', color: 'var(--text-secondary)', border: '1px solid transparent' },
  };
  const sizes = {
    sm: { padding: '6px 12px', fontSize: 12 },
    md: { padding: '9px 18px', fontSize: 13 },
    lg: { padding: '12px 24px', fontSize: 15 },
  };
  return (
    <button onClick={onClick} disabled={disabled || loading} style={{
      ...variants[variant], ...sizes[size],
      borderRadius: 'var(--radius)', cursor: disabled || loading ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.5 : 1, transition: 'opacity 0.15s, transform 0.1s',
      display: 'inline-flex', alignItems: 'center', gap: 6,
      ...style
    }}
      onMouseEnter={e => { if (!disabled && !loading) e.currentTarget.style.transform = 'translateY(-1px)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      {loading && <Spinner size={14} />}
      {children}
    </button>
  );
}

export function Spinner({ size = 20, color = 'currentColor' }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid rgba(255,255,255,0.15)`,
      borderTopColor: color,
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
      flexShrink: 0
    }} />
  );
}

export function Card({ children, title, action, style }) {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)', overflow: 'hidden',
      ...style
    }}>
      {title && (
        <div style={{
          padding: '16px 20px', borderBottom: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>{title}</span>
          {action}
        </div>
      )}
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  );
}

export function MonoText({ children, style }) {
  return (
    <span className="mono" style={{
      fontSize: 12, color: 'var(--text-muted)',
      background: 'rgba(0,0,0,0.3)', padding: '2px 6px',
      borderRadius: 4, wordBreak: 'break-all', ...style
    }}>
      {children}
    </span>
  );
}

export function ProgressBar({ value, max = 100, color = 'var(--accent-primary)', height = 6 }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div style={{ background: 'var(--border)', borderRadius: height, height, overflow: 'hidden' }}>
      <div style={{
        width: `${pct}%`, height: '100%',
        background: color, borderRadius: height,
        transition: 'width 0.5s ease'
      }} />
    </div>
  );
}

export function SectionHeader({ title, subtitle }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{title}</h2>
      {subtitle && <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>{subtitle}</p>}
    </div>
  );
}
