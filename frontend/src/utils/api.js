const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  // Dashboard
  getOverview: () => request('/dashboard/overview'),
  getMetrics: (days = 30) => request(`/dashboard/metrics?days=${days}`),
  getEntities: () => request('/dashboard/entities'),
  simulate: () => request('/dashboard/simulate', { method: 'POST' }),

  // Proofs
  generateSolvency: (body) => request('/proofs/solvency', { method: 'POST', body: JSON.stringify(body) }),
  generateCompliance: (body) => request('/proofs/compliance', { method: 'POST', body: JSON.stringify(body) }),
  generateRisk: (body) => request('/proofs/risk', { method: 'POST', body: JSON.stringify(body) }),
  verifyProof: (proofId) => request(`/proofs/verify/${proofId}`, { method: 'POST' }),
  getProofs: () => request('/proofs'),
  getAlerts: () => request('/proofs/alerts'),
  getRollingProof: (entityId, days = 30) => request(`/proofs/rolling/${entityId}?days=${days}`),

  // Audits
  startAudit: (body) => request('/audits/start', { method: 'POST', body: JSON.stringify(body) }),
  respondAudit: (sessionId, body) => request(`/audits/${sessionId}/respond`, { method: 'POST', body: JSON.stringify(body) }),
  getAudit: (sessionId) => request(`/audits/${sessionId}`),
  getAudits: () => request('/audits'),

  // Federated
  getNetwork: () => request('/federated/network'),
  getModel: () => request('/federated/model'),
  trainRound: (body = {}) => request('/federated/train', { method: 'POST', body: JSON.stringify(body) }),
  predict: (features) => request('/federated/predict', { method: 'POST', body: JSON.stringify({ features }) }),
};
