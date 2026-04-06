import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface AppLayoutProps {
  children: ReactNode;
  /** Max-width utility class. Defaults to max-w-5xl */
  maxWidth?: string;
}

export default function AppLayout({ children, maxWidth = 'max-w-5xl' }: AppLayoutProps) {
  return (
    <div className="min-h-dvh bg-[#08080c]">
      {/* Navbar */}
      <nav className="border-b border-white/[0.04]">
        <div className={`mx-auto flex items-center justify-between px-4 py-4 sm:px-6 ${maxWidth}`}>
          <Link to="/game" className="flex items-center gap-2 text-lg font-black text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600/20 text-base">🎵</span>
            Music Quiz
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/multiplayer"
              className="text-xs font-semibold text-violet-400 transition hover:text-violet-300"
            >
              👥 Multiplayer
            </Link>
            <Link
              to="/login"
              className="text-xs text-zinc-600 transition hover:text-zinc-400"
            >
              Admin
            </Link>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className={`mx-auto px-4 py-8 sm:px-6 ${maxWidth}`}>
        {children}
      </div>
    </div>
  );
}

