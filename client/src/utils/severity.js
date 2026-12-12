export const SEVERITY_META = {
  critical: {
    label: 'Critical',
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    color: '#fb7185',
  },
  high: {
    label: 'High',
    badgeClass: 'border-orange-500/40 bg-orange-500/15 text-orange-600 dark:text-orange-300',
    dotClass: 'bg-orange-500 dark:bg-orange-400',
    color: '#fb923c',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    color: '#fbbf24',
  },
  low: {
    label: 'Low',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    color: '#38bdf8',
  },
  info: {
    label: 'Info',
    badgeClass: 'border-borderSubtle bg-surfaceMuted text-inkMuted',
    dotClass: 'bg-inkMuted',
    color: '#94a3b8',
  },
};

export const FINDING_STATUS_META = {
  open: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300',
  acknowledged: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  resolved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  ignored: 'border-borderSubtle bg-surfaceMuted text-inkMuted',
};
