interface LoadingBlockProps {
  text?: string;
}

export function LoadingBlock({ text = 'Loading…' }: LoadingBlockProps) {
  return (
    <div className="flex items-center justify-center py-20 text-sm text-zinc-500">
      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-zinc-300" />
      {text}
    </div>
  );
}

interface ErrorBlockProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorBlock({ message, onRetry }: ErrorBlockProps) {
  return (
    <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.07] px-6 py-5 text-sm text-red-400">
      <p>{message || 'Something went wrong.'}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 rounded-xl bg-red-500/10 px-4 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
        >
          Retry
        </button>
      )}
    </div>
  );
}

interface EmptyBlockProps {
  text?: string;
}

export function EmptyBlock({ text = 'Nothing here yet.' }: EmptyBlockProps) {
  return (
    <div className="py-16 text-center text-sm text-zinc-600">{text}</div>
  );
}

