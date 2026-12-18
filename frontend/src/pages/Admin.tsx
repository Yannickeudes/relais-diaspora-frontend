import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getUser } from '../lib/session';

interface AlertItem {
  id: number;
  type: string;
  status: string;
  created_at: string;
  detail: { masked_text?: string; score?: number; reasons?: string[] } | null;
  user?: { id: number; public_alias: string; name: string } | null;
}

interface DisputeItem {
  id: number;
  reason: string;
  status: string;
  created_at: string;
  payment?: { id: number; status: string; amount: number };
}

export default function Admin() {
  const user = getUser();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'alerts' | 'disputes' | 'providers'>('alerts');
  const [note, setNote] = useState<Record<number, string>>({});

  const { data: alerts } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => api<{ alerts: { data: AlertItem[] } }>('/admin/alerts'),
    enabled: tab === 'alerts',
  });

  const { data: disputes } = useQuery({
    queryKey: ['disputes'],
    queryFn: () => api<{ disputes: { data: DisputeItem[] } }>('/admin/disputes'),
    enabled: tab === 'disputes',
  });

  const { data: providers } = useQuery({
    queryKey: ['providers'],
    queryFn: () => api<{ providers: { data: { id: number; name: string; public_alias: string; email: string }[] } }>('/admin/providers/pending'),
    enabled: tab === 'providers',
  });

  const refresh = () => qc.invalidateQueries();

  const resolveAlert = useMutation({ mutationFn: (id: number) => api(`/admin/alerts/${id}/resolve`, { method: 'POST' }), onSuccess: refresh });
  const validateProvider = useMutation({ mutationFn: (id: number) => api(`/admin/providers/${id}/validate`, { method: 'POST' }), onSuccess: refresh });
  const rejectProvider = useMutation({ mutationFn: (id: number) => api(`/admin/providers/${id}/reject`, { method: 'POST' }), onSuccess: refresh });
  const resolveDispute = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      api(`/admin/disputes/${id}/resolve`, { method: 'POST', json: { action, note: note[id] || 'Décision du responsable' } }),
    onSuccess: refresh,
  });

  if (!user || !['responsable', 'admin'].includes(user.role)) {
    return <p className="text-slate-500">Accès réservé aux responsables.</p>;
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Back-office</h1>
      <div className="flex gap-2 mb-4">
        {(['alerts', 'disputes', 'providers'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-sm ${tab === t ? 'bg-brand-700 text-white' : 'bg-white border'}`}>
            {t === 'alerts' ? 'Alertes' : t === 'disputes' ? 'Litiges' : 'Intervenants'}
          </button>
        ))}
      </div>

      {tab === 'alerts' && (
        <div className="space-y-2">
          {alerts?.alerts.data.map((a) => (
            <div key={a.id} className="bg-white rounded-xl border p-4">
              <div className="flex justify-between">
                <div>
                  <p className="font-medium text-sm">{a.type} — {a.user?.public_alias}</p>
                  <p className="text-xs text-slate-400">{new Date(a.created_at).toLocaleString('fr-FR')} · score {a.detail?.score}</p>
                  {a.detail?.masked_text && <p className="text-sm text-slate-500 mt-1">« {a.detail.masked_text} »</p>}
                </div>
                {a.status === 'nouvelle' && (
                  <button onClick={() => resolveAlert.mutate(a.id)} className="text-sm text-brand-700 underline">Résoudre</button>
                )}
              </div>
            </div>
          ))}
          {alerts?.alerts.data.length === 0 && <p className="text-slate-500">Aucune alerte.</p>}
        </div>
      )}

      {tab === 'disputes' && (
        <div className="space-y-2">
          {disputes?.disputes.data.map((d) => (
            <div key={d.id} className="bg-white rounded-xl border p-4">
              <p className="font-medium text-sm">Litige #{d.id} — {d.payment?.amount?.toLocaleString('fr-FR')} FCFA</p>
              <p className="text-sm text-slate-500">{d.reason}</p>
              {d.status === 'ouverte' && (
                <div className="mt-2 flex gap-2">
                  <input className="border rounded-lg px-3 py-1.5 text-sm flex-1" placeholder="Note de décision" value={note[d.id] ?? ''} onChange={(e) => setNote({ ...note, [d.id]: e.target.value })} />
                  <button onClick={() => resolveDispute.mutate({ id: d.id, action: 'release' })} className="bg-brand-700 text-white px-3 py-1.5 rounded text-sm">Verser</button>
                  <button onClick={() => resolveDispute.mutate({ id: d.id, action: 'refund' })} className="bg-red-600 text-white px-3 py-1.5 rounded text-sm">Rembourser</button>
                </div>
              )}
            </div>
          ))}
          {disputes?.disputes.data.length === 0 && <p className="text-slate-500">Aucun litige.</p>}
        </div>
      )}

      {tab === 'providers' && (
        <div className="space-y-2">
          {providers?.providers.data.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border p-4 flex justify-between items-center">
              <div>
                <p className="font-medium text-sm">{p.name} ({p.public_alias})</p>
                <p className="text-xs text-slate-400">{p.email}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => validateProvider.mutate(p.id)} className="bg-brand-700 text-white px-3 py-1.5 rounded text-sm">Valider</button>
                <button onClick={() => rejectProvider.mutate(p.id)} className="bg-red-600 text-white px-3 py-1.5 rounded text-sm">Rejeter</button>
              </div>
            </div>
          ))}
          {providers?.providers.data.length === 0 && <p className="text-slate-500">Aucun intervenant en attente.</p>}
        </div>
      )}
    </div>
  );
}
