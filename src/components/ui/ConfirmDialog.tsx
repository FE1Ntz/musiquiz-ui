import { useEffect, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  loading,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={onCancel}
      className="fixed inset-0 z-50 m-auto max-w-md rounded-2xl border border-white/10 bg-[#13131a] p-0 text-zinc-200 backdrop:bg-black/60"
    >
      <div className="px-6 pt-6 pb-2">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        {message && <p className="mt-2 text-sm text-zinc-400">{message}</p>}
      </div>
      <div className="flex justify-end gap-2 px-6 py-4">
        <button
          onClick={onCancel}
          className="rounded-xl border border-white/10 bg-white/5 px-5 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-violet-500 disabled:opacity-40"
        >
          {loading ? 'Working…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

