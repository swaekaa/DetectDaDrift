import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-indigo-400">
        404
      </p>
      <h2 className="mt-2 text-xl font-semibold text-slate-100">
        Page not found
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        The requested route does not exist in DriftDetect.
      </p>
      <Link
        to="/"
        className="mt-5 rounded-md border border-borderSubtle bg-surface px-4 py-2 text-sm font-medium text-slate-200 hover:border-indigo-500/50"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}

