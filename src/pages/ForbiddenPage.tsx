import { Link } from 'react-router-dom';

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#08080c] px-4 text-center">
      <div>
        <div className="mb-4 text-5xl">🚫</div>
        <h1 className="mb-2 text-3xl font-black text-white">403 — Forbidden</h1>
        <p className="mb-6 text-sm text-zinc-500">
          You don't have permission to access this page.
        </p>
        <Link
          to="/admin"
          className="rounded-xl bg-white/[0.06] px-6 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-white/[0.1]"
        >
          ← Back to Admin
        </Link>
      </div>
    </div>
  );
}

