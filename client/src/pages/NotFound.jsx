import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-[#95A4FC]">
        404
      </p>
      <h2 className="mt-2 text-xl font-semibold text-ink">
        Page not found
      </h2>
      <p className="mt-1 text-sm text-inkMuted">
        The requested route does not exist in DriftDetect.
      </p>
      <Link
        to="/"
        className="mt-5 rounded-lg border border-borderSubtle bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surfaceMuted"
      >
        Return to Overview
      </Link>
    </div>
  );
}
