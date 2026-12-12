import { useOutletContext } from 'react-router-dom';
import { Settings as SettingsIcon, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import RiskRulesReference from '../components/drift/RiskRulesReference.jsx';

export default function Settings() {
  const { health } = useOutletContext() || {};
  const { user } = useAuth();

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-borderSubtle bg-surface p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-400">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">Account Profile</h2>
            <p className="text-xs text-slate-400">
              Authenticated via JWT Bearer session
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-md border border-borderSubtle bg-canvas p-3">
            <p className="text-[11px] text-slate-400">Name</p>
            <p className="mt-1 text-sm font-medium text-slate-100">{user?.name}</p>
          </div>
          <div className="rounded-md border border-borderSubtle bg-canvas p-3">
            <p className="text-[11px] text-slate-400">Email</p>
            <p className="mt-1 text-sm font-medium text-slate-100">{user?.email}</p>
          </div>
          <div className="rounded-md border border-borderSubtle bg-canvas p-3">
            <p className="text-[11px] text-slate-400">Role</p>
            <p className="mt-1 font-mono text-sm uppercase text-indigo-300">{user?.role}</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-borderSubtle bg-surface p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Platform Scope & Safety Guarantees</span>
        </div>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400">
          <li>
            DriftDetect v1 performs deterministic configuration snapshot comparison (HCL2 `.tf`, `.tf.json`, and canonical JSON).
          </li>
          <li>
            Observed snapshots represent uploaded or simulated configuration states—it does not poll live cloud provider APIs or store cloud credentials.
          </li>
          <li>
            Remediation guidance is deterministic and informational; DriftDetect never auto-executes infrastructure changes.
          </li>
        </ul>
      </div>

      <RiskRulesReference />

      <div className="rounded-lg border border-borderSubtle bg-surface p-5">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-slate-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Live Backend Diagnostics
          </h3>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-md border border-borderSubtle bg-canvas p-4 font-mono text-xs text-slate-300">
          {JSON.stringify(health || { status: 'loading' }, null, 2)}
        </pre>
      </div>
    </div>
  );
}
