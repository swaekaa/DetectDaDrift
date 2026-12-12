import { FINDING_STATUS_META } from '../../utils/severity.js';

export default function FindingStatusBadge({ status = 'open' }) {
  const cls = FINDING_STATUS_META[status] || FINDING_STATUS_META.open;
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}
    >
      {status}
    </span>
  );
}

