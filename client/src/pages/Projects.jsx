import { Link } from 'react-router-dom';
import { FolderGit2, ArrowRight } from 'lucide-react';

export default function Projects() {
  return (
    <div className="rounded-lg border border-borderSubtle bg-surface p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-400">
            <FolderGit2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">Projects</h2>
            <p className="text-sm text-slate-400">
              Placeholder view — Project management CRUD and ownership scoping will be implemented in an upcoming task.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-md border border-dashed border-borderSubtle bg-canvas/70 p-6 text-center">
        <p className="text-sm font-medium text-slate-300">
          No projects loaded yet (placeholder state)
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Preview the project detail route structure below.
        </p>
        <Link
          to="/projects/sample-placeholder"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50 hover:text-indigo-300"
        >
          <span>Inspect Project Detail Route</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

