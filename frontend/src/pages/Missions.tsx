import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

interface Mission {
  id: number;
  status: string;
  created_at: string;
  demand?: { id: number; type: string; title: string };
  payment?: { id: number; status: string; amount: number } | null;
}

const STATUS_LABELS: Record<string, string> = {
  attribuee: 'Attribuée', en_cours: 'En cours', preuve_deposee: 'Preuve déposée',
  en_route: 'En route', livree: 'Livrée', confirmee: 'Confirmée',
  annulee: 'Annulée', litige: 'Litige',
};

export default function Missions() {
  const { data, isLoading } = useQuery({
    queryKey: ['missions'],
    queryFn: () => api<{ missions: { data: Mission[] } }>('/missions/mine'),
  });

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Mes missions</h1>
      {isLoading && <p className="text-slate-500">Chargement…</p>}
      <div className="space-y-3">
        {data?.missions.data.map((m) => (
          <Link key={m.id} to={`/missions/${m.id}`} className="block bg-white rounded-xl border p-4 hover:shadow">
            <div className="flex justify-between">
              <div>
                <p className="font-semibold">{m.demand?.title ?? `Mission #${m.id}`}</p>
                <p className="text-xs text-slate-400">{m.demand?.type}</p>
              </div>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full h-fit ${m.status === 'confirmee' ? 'bg-green-100 text-green-700' : m.status === 'litige' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                {STATUS_LABELS[m.status] ?? m.status}
              </span>
            </div>
            {m.payment && <p className="text-sm text-brand-700 mt-2">Paiement : {m.payment.amount.toLocaleString('fr-FR')} FCFA — {m.payment.status}</p>}
          </Link>
        ))}
        {data && data.missions.data.length === 0 && <p className="text-slate-500">Aucune mission pour le moment.</p>}
      </div>
    </div>
  );
}
