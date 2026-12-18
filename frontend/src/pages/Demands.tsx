import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

interface Demand {
  id: number;
  type: string;
  title: string;
  description: string;
  budget_max: number | null;
  city: string | null;
  deadline: string | null;
  status: string;
  offers_count?: number;
}

const TYPES: Record<string, string> = {
  course: 'Course', service: 'Service', maison: 'Maison vide', construction: 'Construction',
};

export default function Demands() {
  const [type, setType] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['demands', type],
    queryFn: () => api<{ demands: { data: Demand[] } }>(`/demands${type ? `?type=${type}` : ''}`),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Demandes ouvertes</h1>
        <Link to="/demands/new" className="bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">+ Publier</Link>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto">
        {['', 'course', 'service', 'maison', 'construction'].map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${type === t ? 'bg-brand-700 text-white' : 'bg-white border'}`}
          >
            {t === '' ? 'Toutes' : TYPES[t]}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-slate-500">Chargement…</p>}
      <div className="space-y-3">
        {data?.demands.data.map((d) => (
          <Link key={d.id} to={`/demands/${d.id}`} className="block bg-white rounded-xl border p-4 hover:shadow">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-semibold text-brand-700 uppercase">{TYPES[d.type] ?? d.type}</span>
                <h2 className="font-semibold">{d.title}</h2>
              </div>
              {d.budget_max && <span className="text-sm font-bold text-brand-700">{d.budget_max.toLocaleString('fr-FR')} FCFA</span>}
            </div>
            <p className="text-sm text-slate-500 mt-1 line-clamp-2">{d.description}</p>
            <p className="text-xs text-slate-400 mt-2">{d.city ?? '—'} {d.deadline ? `· avant le ${d.deadline}` : ''}</p>
          </Link>
        ))}
        {data && data.demands.data.length === 0 && <p className="text-slate-500">Aucune demande ouverte.</p>}
      </div>
    </div>
  );
}
