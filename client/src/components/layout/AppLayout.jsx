import { useEffect, useState } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import { fetchHealthStatus } from '../../services/api.js';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const matches = useMatches();

  const currentMatch = [...matches].reverse().find((m) => m.handle?.title);
  const pageTitle = currentMatch?.handle?.title || 'DriftDetect';

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const res = await fetchHealthStatus();
        if (active) {
          setHealth(res.data);
        }
      } catch {
        if (active) {
          setHealth({ status: 'unreachable' });
        }
      }
    }

    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen bg-canvas text-slate-100">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={pageTitle}
          onMenuClick={() => setSidebarOpen(true)}
          health={health}
        />

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-6xl">
            <Outlet context={{ health }} />
          </div>
        </main>
      </div>
    </div>
  );
}

