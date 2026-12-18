import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { clearSession, getUser } from '../lib/session';
import { subscribePush } from '../lib/push';

const NAV: { to: string; label: string; end?: boolean; roles?: string[] }[] = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/missions', label: 'Mes missions' },
  { to: '/demands', label: 'Demandes' },
  { to: '/admin', label: 'Back-office', roles: ['responsable', 'admin'] },
];

export default function Layout() {
  const [user] = useState(getUser());
  const navigate = useNavigate();
  const online = navigator.onLine;

  useEffect(() => {
    const handler = () => location.reload();
    window.addEventListener('online', handler);
    window.addEventListener('offline', handler);
    return () => {
      window.removeEventListener('online', handler);
      window.removeEventListener('offline', handler);
    };
  }, []);

  // F15 — active les notifications Web Push une fois connecté.
  useEffect(() => {
    if (user) void subscribePush();
  }, [user]);

  if (!user) return <Outlet />;

  const logout = () => {
    clearSession();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-brand-700 text-white sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <span className="font-bold">Relais Diaspora</span>
          <div className="flex items-center gap-3 text-sm">
            {!online && <span className="bg-amber-400 text-slate-900 px-2 py-0.5 rounded">Hors ligne</span>}
            <span className="opacity-90">{user.public_alias}</span>
            <button onClick={logout} className="underline opacity-80 hover:opacity-100">Quitter</button>
          </div>
        </div>
        <nav className="max-w-3xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {NAV.filter((n) => !n.roles || n.roles.includes(user.role)).map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `px-3 py-2 text-sm rounded-t whitespace-nowrap ${isActive ? 'bg-slate-50 text-brand-700 font-semibold' : 'text-brand-50 opacity-80'}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
      <footer className="text-center text-xs text-slate-400 py-4">
        Aucun contact n'est visible sur la plateforme. Usage réservé à la démonstration.
      </footer>
    </div>
  );
}
