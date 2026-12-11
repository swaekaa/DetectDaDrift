import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function ProjectDetails() {
  const { projectId } = useParams();

  return (
    <div className="space-y-4">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Projects</span>
      </Link>

      <div className="rounded-lg border border-borderSubtle bg-surface p-6">
        <h2 className="text-base font-semibold text-slate-100">
          Project Details (Placeholder)
        </h2>
        <p className="mt-1 font-mono text-xs text-indigo-300">
          Route param projectId: {projectId}
        </p>
        <p className="mt-3 text-sm text-slate-400">
          Desired/observed configuration snapshots, scan triggers, and project drift history will render here once backend models and APIs are implemented.
        </p>
      </div>
    </div>
  );
}

