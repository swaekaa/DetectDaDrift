import { useCallback, useEffect, useState } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import RightActivityRail from './RightActivityRail.jsx';
import { fetchHealthStatus } from '../../services/api.js';
import { fetchDashboardStats } from '../../services/dashboardService.js';
import { listUserAuditLogs } from '../../services/auditService.js';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightRailOpen, setRightRailOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [health, setHealth] = useState(null);
  const [railData, setRailData] = useState({
    recentScans: [],
    projectSummaries: [],
    auditLogs: [],
  });
  const matches = useMatches();

  const currentMatch = [...matches].reverse().find((m) => m.handle?.title);
  const pageTitle = currentMatch?.handle?.title || 'Overview';

  const refreshWorkspaceMeta = useCallback(async () => {
    try {
      const [healthRes, statsData, auditRes] = await Promise.allSettled([
        fetchHealthStatus(),
        fetchDashboardStats(),
        listUserAuditLogs({ limit: 6 }),
      ]);

      if (healthRes.status === 'fulfilled') {
        setHealth(healthRes.value.data);
      } else {
        setHealth({ status: 'unreachable' });
      }

      setRailData({
        recentScans:
          statsData.status === 'fulfilled' ? statsData.value.recentScans || [] : [],
        projectSummaries:
          statsData.status === 'fulfilled' ? statsData.value.projectSummaries || [] : [],
        auditLogs: auditRes.status === 'fulfilled' ? auditRes.value.data || [] : [],
      });
    } catch {
      setHealth({ status: 'unreachable' });
    }
  }, []);

  useEffect(() => {
    refreshWorkspaceMeta();
  }, [refreshWorkspaceMeta]);

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        projectSummaries={railData.projectSummaries}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={pageTitle}
          onMenuClick={() => setSidebarOpen(true)}
          onToggleRightRail={() => setRightRailOpen((prev) => !prev)}
          rightRailOpen={rightRailOpen}
          health={health}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-6xl">
            <Outlet context={{ health, refreshWorkspaceMeta }} />
          </div>
        </main>
      </div>

      <RightActivityRail
        isOpen={rightRailOpen}
        onClose={() => setRightRailOpen(false)}
        health={health}
        recentScans={railData.recentScans}
        auditLogs={railData.auditLogs}
        projectSummaries={railData.projectSummaries}
      />
    </div>
  );
}
