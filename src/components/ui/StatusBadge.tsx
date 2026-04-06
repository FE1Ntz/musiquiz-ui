const MAP: Record<string, string> = {
  // confidence
  high:   'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  medium: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  low:    'bg-red-500/15 text-red-400 border-red-500/30',
  // generic flags
  active:   'bg-violet-500/15 text-violet-400 border-violet-500/30',
  inactive: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  pending:   'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
};

export default function StatusBadge({ status }: { status: string }) {
  const cls = MAP[status] || 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30';
  return (
    <span className={`inline-block rounded-lg border px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}>
      {status}
    </span>
  );
}

