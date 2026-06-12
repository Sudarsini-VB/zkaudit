import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Proofs from './pages/Proofs';
import Audits from './pages/Audits';
import Federated from './pages/Federated';
import Alerts from './pages/Alerts';
import Docs from './pages/Docs';

const PAGES = {
  dashboard: Dashboard,
  proofs: Proofs,
  audits: Audits,
  federated: Federated,
  alerts: Alerts,
  docs: Docs,
};

export default function App() {
  const [page, setPage] = useState('dashboard');
  const Page = PAGES[page] || Dashboard;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar active={page} onChange={setPage} />
      <main style={{
        flex: 1, overflowY: 'auto',
        padding: '28px 32px',
        background: 'var(--bg-base)'
      }}>
        <Page />
      </main>
    </div>
  );
}
