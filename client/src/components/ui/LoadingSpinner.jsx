import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-2.5 py-8 text-sm text-slate-400 ${className}`}>
      <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
      <span>{label}</span>
    </div>
  );
}

