export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-lg border border-dashed border-borderSubtle bg-surface/50 px-6 py-10 text-center">
      {Icon && (
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-slate-800 text-slate-400">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="mt-3 text-sm font-semibold text-slate-200">{title}</h3>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-400">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

