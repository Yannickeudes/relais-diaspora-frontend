import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getUser } from '../lib/session';

interface Offer {
  id: number;
  price: number;
  delay_days: number | null;
  message: string | null;
  status: string;
  provider?: { id: number; public_alias: string };
}

interface Demand {
  id: number;
  type: string;
  title: string;
  description: string;
  budget_max: number | null;
  city: string | null;
  deadline: string | null;
  status: string;
  client_id: number;
  payload: Record<string, unknown> | null;
}

export default function DemandDetail() {
  const { id } = useParams();
  const user = getUser();
  const qc = useQueryClient();
  const [offer, setOffer] = useState({ price: '', delay_days: '', message: '' });
  const [error, setError] = useState('');

  const { data } = useQuery({
    queryKey: ['demand', id],
    queryFn: () => api<{ demand: Demand; offers: Offer[] }>(`/demands/${id}`),
  });

  const isOwner = data?.demand.client_id === user?.id;
  const canOffer = user?.role === 'intervenant' && user.status === 'active' && data?.demand.status === 'publiee' && !isOwner;

  const propose = useMutation({
    mutationFn: () => api(`/demands/${id}/offers`, {
      method: 'POST',
      json: { price: Number(offer.price), delay_days: offer.delay_days ? Number(offer.delay_days) : null, message: offer.message || null },
    }),
    onSuccess: () => { setError(''); qc.invalidateQueries({ queryKey: ['demand', id] }); },
    onError: (e) => setError(e instanceof Error ? e.message : 'Erreur'),
  });

  const accept = useMutation({
    mutationFn: (offerId: number) => api(`/demands/${id}/offers/${offerId}/accept`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['demand', id] }),
  });

  if (!data) return <p className="text-slate-500">Chargement…</p>;
  const d = data.demand;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-5">
        <h1 className="text-lg font-bold">{d.title}</h1>
        <p className="text-sm text-slate-500 mt-1">{d.description}</p>
        <dl className="grid grid-cols-2 gap-2 mt-3 text-sm">
          <div><dt className="text-slate-400">Type</dt><dd>{d.type}</dd></div>
          <div><dt className="text-slate-400">Budget max</dt><dd>{d.budget_max ? `${d.budget_max.toLocaleString('fr-FR')} FCFA` : '—'}</dd></div>
          <div><dt className="text-slate-400">Ville</dt><dd>{d.city ?? '—'}</dd></div>
          <div><dt className="text-slate-400">Échéance</dt><dd>{d.deadline ?? '—'}</dd></div>
        </dl>
        {d.payload && <pre className="mt-3 text-xs bg-slate-50 rounded p-2 overflow-x-auto">{JSON.stringify(d.payload, null, 2)}</pre>}
      </div>

      {canOffer && (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold mb-3">Faire une offre</h2>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <input className="border rounded-lg px-3 py-2" type="number" placeholder="Prix (FCFA)" value={offer.price} onChange={(e) => setOffer({ ...offer, price: e.target.value })} />
            <input className="border rounded-lg px-3 py-2" type="number" placeholder="Délai (jours)" value={offer.delay_days} onChange={(e) => setOffer({ ...offer, delay_days: e.target.value })} />
          </div>
          <textarea className="w-full border rounded-lg px-3 py-2 mb-2" rows={2} placeholder="Message (sans coordonnées)" value={offer.message} onChange={(e) => setOffer({ ...offer, message: e.target.value })} />
          {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
          <button onClick={() => propose.mutate()} disabled={!offer.price || propose.isPending} className="bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
            Proposer
          </button>
        </div>
      )}

      {isOwner && data.offers.length > 0 && (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold mb-3">Offres reçues ({data.offers.length})</h2>
          <div className="space-y-2">
            {data.offers.map((o) => (
              <div key={o.id} className="border rounded-lg p-3 flex items-center justify-between">
                <div>
                  <p className="font-medium">{o.provider?.public_alias} — {o.price.toLocaleString('fr-FR')} FCFA{o.delay_days ? ` · ${o.delay_days} j` : ''}</p>
                  {o.message && <p className="text-sm text-slate-500">{o.message}</p>}
                </div>
                {d.status === 'publiee' && o.status === 'en_attente' && (
                  <button onClick={() => accept.mutate(o.id)} className="bg-brand-700 text-white px-3 py-1.5 rounded text-sm">Accepter</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
