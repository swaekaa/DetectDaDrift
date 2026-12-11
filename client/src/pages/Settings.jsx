import { useOutletContext } from 'react-router-dom';
import { Settings as SettingsIcon } from 'lucide-react';

export default function Settings() {
  const { health } = useOutletContext() || {};

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-borderSubtle bg-surface p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-800 text-slate-300">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Settings (Placeholder)
            </h2>
            <p className="text-sm text-slate-400">
              Environment, risk rule preferences, and account settings will be configured here in later tasks.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-borderSubtle bg-surface p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Live Backend Diagnostics
        </h3>
        <pre className="mt-3 overflow-x-auto rounded-md border border-borderSubtle bg-canvas p-4 font-mono text-xs text-slate-300">
          {JSON.stringify(health || { status: 'loading' }, null, 2)}
        </pre>
      </div>
    </div>
  );
}

