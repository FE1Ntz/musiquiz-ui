import { NavLink } from 'react-router-dom';
import useAuth from '../../auth/useAuth';

const links = [
  { to: '/admin/artists', label: 'Artists', icon: '🔍' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-white/[0.06] bg-[#0c0c11]">
      <NavLink to="/admin" end className="flex items-center gap-2 px-5 py-5 text-base font-black text-white">
        <span className="text-xl">🎛️</span> Admin
      </NavLink>

      <nav className="flex flex-1 flex-col gap-0.5 px-3">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
                isActive
                  ? 'bg-violet-600/15 text-violet-400'
                  : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300'
              }`
            }
          >
            <span>{icon}</span> {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/[0.06] px-4 py-4">
        {user && (
          <div className="mb-3">
            <div className="truncate text-xs font-semibold text-zinc-300">{user.name}</div>
            <div className="truncate text-[10px] text-zinc-600">{user.email}</div>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <button
            onClick={logout}
            className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-zinc-500 transition hover:bg-white/[0.04] hover:text-zinc-300"
          >
            Sign out
          </button>
        </div>
        <NavLink to="/" className="mt-3 block text-xs text-zinc-600 hover:text-zinc-400">
          ← Back to Quiz
        </NavLink>
      </div>
    </aside>
  );
}

