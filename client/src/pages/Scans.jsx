import { ScanSearch } from 'lucide-react';

export default function Scans() {
  return (
    <div className="rounded-lg border border-borderSubtle bg-surface p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-400">
          <ScanSearch className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Drift Scans (Placeholder)
          </h2>
          <p className="text-sm text-slate-400">
            Scan execution, historical results, and severity-classified attribute findings will be implemented after the drift engine module.
          </p>
        </div>
      </div>
    </div>
  );
}

