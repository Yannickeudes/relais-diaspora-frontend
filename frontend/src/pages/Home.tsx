import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUser } from '../lib/session';
import { api } from '../lib/api';
import { useQuery } from '@tanstack/react-query';

export default function Home() {
  const user = getUser();
  const { data: demands } = useQuery({
    queryKey: ['demands-home'],
    queryFn: () => api<{ demands: { data: { id: number; title: string; type: string }[] } }>('/demands'),
  });

  useEffect(() => {
    // Enregistre le service worker pour le mode hors connexion.
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <section className="bg-brand-700 text-white rounded-2xl p-6">
        <h1 className="text-2xl font-bold">Confiez une mission au pays, en confiance.</h1>
        <p className="mt-2 opacity-90 text-sm">
          Courses, services, surveillance de maison, suivi de chantier. Sans jamais échanger vos coordonnées.
        </p>
        {user?.role === 'client' && (
          <Link to="/demands/new" className="inline-block mt-4 bg-white text-brand-700 px-4 py-2 rounded-lg font-semibold text-sm">
            Publier une demande
          </Link>
        )}
      </section>

      <section>
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-bold">Demandes récentes</h2>
          <Link to="/demands" className="text-sm text-brand-700">Tout voir</Link>
        </div>
        <div className="space-y-2">
          {demands?.demands.data.slice(0, 5).map((d) => (
            <Link key={d.id} to={`/demands/${d.id}`} className="block bg-white rounded-lg border p-3 text-sm hover:shadow">
              <span className="text-xs text-brand-700 font-semibold uppercase">{d.type}</span> — {d.title}
            </Link>
          ))}
          {demands?.demands.data.length === 0 && <p className="text-sm text-slate-500">Aucune demande ouverte.</p>}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 text-center text-sm">
        {[
          ['🔒', 'Contacts masqués'],
          ['💳', 'Paiement séquestré'],
          ['📡', 'Hors connexion'],
        ].map(([icon, label]) => (
          <div key={label} className="bg-white rounded-xl border p-3">
            <div className="text-2xl">{icon}</div>
            <div className="mt-1 text-slate-600">{label}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
