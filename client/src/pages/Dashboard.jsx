import { useOutletContext } from 'react-router-dom';
import { Server, Database, Layers, ShieldCheck } from 'lucide-react';

const placeholderModules = [
  {
    title: 'Projects & Environments',
    description: 'Project creation and ownership-scoped infrastructure workspaces.',
    status: 'Placeholder — Scheduled for Project CRUD task',
    icon: Layers,
  },
  {
    title: 'Configuration Snapshots',
    description: 'Immutable desired and observed HCL/JSON configuration snapshots.',
    status: 'Placeholder — Scheduled for Configuration Ingestion task',
    icon: Server,
  },
  {
    title: 'Deterministic Drift Scans',
    description: 'Resource and attribute-level diff analysis with severity rules.',
    status: 'Placeholder — Scheduled for Drift Engine task',
    icon: ShieldCheck,
  },
];

export default function Dashboard() {
  const { health } = useOutletContext() || {};

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-borderSubtle bg-surface p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Platform Initialization Status
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Repository scaffold is active. Live analytics will appear here once persistence and scan modules are implemented.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-xs text-indigo-300">
            GET /api/health
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-borderSubtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
              <Server className="h-3.5 w-3.5 text-indigo-400" />
              <span>API Service</span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-100">
              {health?.service || 'Checking backend service...'}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Status: {health?.status || 'pending'}
            </p>
          </div>

          <div className="rounded-md border border-borderSubtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
              <Database className="h-3.5 w-3.5 text-amber-400" />
              <span>Database Connection</span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-100">
              {health?.database?.status || 'unknown'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {health?.database?.message || 'Waiting for health check response.'}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {placeholderModules.map(({ title, description, status, icon: Icon }) => (
          <div
            key={title}
            className="rounded-lg border border-dashed border-borderSubtle bg-surface/60 p-5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-800 text-slate-300">
              <Icon className="h-4 w-4" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-200">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {description}
            </p>
            <p className="mt-4 font-mono text-[11px] text-slate-500">{status}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

