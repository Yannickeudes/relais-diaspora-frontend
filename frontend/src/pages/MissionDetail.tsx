import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getEcho } from '../lib/echo';
import { getUser } from '../lib/session';
import CallButton from '../components/CallButton';

interface Message {
  id: number;
  body: string;
  was_filtered: boolean;
  created_at: string;
  user_id: number;
  author_alias?: string;
}

interface Step {
  id: number;
  type: string;
  note: string | null;
  occurred_at: string | null;
  created_at: string;
  amount?: number | null;
  author_alias?: string;
  milestone?: { id: number; status: string; amount: number } | null;
}

interface Payment {
  id: number;
  status: string;
  status_label?: string;
  amount: number;
  currency: string;
}

export default function MissionDetail() {
  const { id } = useParams();
  const user = getUser();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const [code, setCode] = useState('');
  const [deliveryCode, setDeliveryCode] = useState<string | null>(null);
  const [jalonAmount, setJalonAmount] = useState('');
  const [error, setError] = useState('');
  const chatEnd = useRef<HTMLDivElement>(null);

  const { data: mission } = useQuery({
    queryKey: ['mission', id],
    queryFn: () => api<{ mission: { id: number; status: string; client_id: number; provider_id: number; demand?: { title: string; type: string }; offer?: { price: number }; payment?: Payment | null }; counterpart: string }>(`/missions/${id}`),
  });

  const { data: messages } = useQuery({
    queryKey: ['messages', id],
    queryFn: () => api<{ messages: Message[] }>(`/missions/${id}/messages`),
    refetchInterval: 15000,
  });

  const { data: steps } = useQuery({
    queryKey: ['steps', id],
    queryFn: () => api<{ steps: Step[] }>(`/missions/${id}/steps`),
    refetchInterval: 15000,
  });

  // Temps réel : nouveaux messages et étapes via Reverb.
  useEffect(() => {
    if (!id) return;
    const echo = getEcho();
    const channel = echo.private(`mission.${id}`);
    channel.listen('.message.posted', () => qc.invalidateQueries({ queryKey: ['messages', id] }));
    channel.listen('.step.declared', () => qc.invalidateQueries({ queryKey: ['steps', id] }));
    channel.listen('.payment.changed', () => qc.invalidateQueries({ queryKey: ['mission', id] }));
    return () => { echo.leave(`mission.${id}`); };
  }, [id, qc]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = useMutation({
    mutationFn: () => api(`/missions/${id}/messages`, { method: 'POST', json: { body } }),
    onSuccess: () => { setBody(''); qc.invalidateQueries({ queryKey: ['messages', id] }); },
    onError: (e) => setError(e instanceof Error ? e.message : 'Erreur'),
  });

  const addStep = useMutation({
    mutationFn: (payload: { type: string; amount?: number }) =>
      api(`/missions/${id}/steps`, { method: 'POST', json: payload }),
    onSuccess: () => { setJalonAmount(''); qc.invalidateQueries({ queryKey: ['steps', id] }); },
  });

  const pay = useMutation({
    mutationFn: () => api(`/missions/${id}/payments`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mission', id] }),
    onError: (e) => setError(e instanceof Error ? e.message : 'Erreur paiement'),
  });

  const confirmDelivery = useMutation({
    mutationFn: () => api(`/missions/${id}/payments/confirm`, { method: 'POST', json: { code } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mission', id] }),
    onError: (e) => setError(e instanceof Error ? e.message : 'Code invalide'),
  });

  const confirmReceipt = useMutation({
    mutationFn: () => api(`/missions/${id}/payments/receipt`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mission', id] }),
  });

  const genCode = useMutation({
    mutationFn: () => api<{ delivery_code: string }>(`/missions/${id}/delivery-code`, { method: 'POST' }),
    onSuccess: (d) => setDeliveryCode(d.delivery_code),
  });

  const releaseMilestone = useMutation({
    mutationFn: (stepId: number) => api(`/missions/${id}/steps/${stepId}/release`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['steps', id] });
      qc.invalidateQueries({ queryKey: ['mission', id] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Erreur jalon'),
  });

  const dispute = useMutation({
    mutationFn: () => api(`/missions/${id}/payments/dispute`, { method: 'POST', json: { reason: 'Litige déclaré par le client' } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mission', id] }),
  });

  if (!mission) return <p className="text-slate-500">Chargement…</p>;
  const m = mission.mission;
  const isClient = m.client_id === user?.id;
  const isProvider = m.provider_id === user?.id;
  const payment = m.payment;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="font-bold">{m.demand?.title}</h1>
            <p className="text-sm text-slate-500">{m.demand?.type} · avec {mission.counterpart}</p>
          </div>
          <span className="text-xs font-semibold bg-slate-100 px-2 py-1 rounded-full">{m.status}</span>
        </div>
        <div className="flex gap-2 mt-3">
          <CallButton missionId={Number(id)} />
        </div>
      </div>

      {/* Paiement */}
      <div className="bg-white rounded-xl border p-4">
        <h2 className="font-semibold mb-2">Paiement</h2>
        {payment ? (
          <div className="space-y-2">
            <p className="text-sm">{payment.amount?.toLocaleString('fr-FR')} {payment.currency} — <strong>{payment.status_label ?? payment.status}</strong></p>
            {isClient && payment.status === 'sequestre' && (
              <div className="flex gap-2">
                <input className="border rounded-lg px-3 py-1.5 text-sm w-32" inputMode="numeric" maxLength={6} placeholder="Code remise" value={code} onChange={(e) => setCode(e.target.value)} />
                <button onClick={() => confirmDelivery.mutate()} className="bg-brand-700 text-white px-3 py-1.5 rounded text-sm">Valider la livraison</button>
              </div>
            )}
            {isProvider && payment.status === 'attente_confirmation' && (
              <button onClick={() => confirmReceipt.mutate()} className="bg-brand-700 text-white px-3 py-1.5 rounded text-sm">Confirmer la réception</button>
            )}
            {(isClient || isProvider) && ['sequestre', 'attente_confirmation'].includes(payment.status) && (
              <button onClick={() => dispute.mutate()} className="text-red-600 text-sm underline">Signaler un litige</button>
            )}
          </div>
        ) : isClient ? (
          <button onClick={() => pay.mutate()} disabled={pay.isPending} className="bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
            Payer {m.offer?.price?.toLocaleString('fr-FR')} FCFA
          </button>
        ) : (
          <p className="text-sm text-slate-500">En attente du paiement du client.</p>
        )}
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
      </div>

      {/* Étapes / preuves */}
      <div className="bg-white rounded-xl border p-4">
        <h2 className="font-semibold mb-3">Suivi</h2>
        <ol className="space-y-2">
          {steps?.steps.map((s) => (
            <li key={s.id} className="flex gap-3 text-sm">
              <span className="w-2 h-2 mt-1.5 rounded-full bg-brand-500 shrink-0" />
              <div>
                <span className="font-medium">{s.type}</span>
                {s.type === 'jalon' && s.amount ? <span className="text-slate-600"> — {s.amount.toLocaleString('fr-FR')} FCFA</span> : null}
                {s.note && <span className="text-slate-500"> — {s.note}</span>}
                {s.type === 'jalon' && s.milestone && (
                  <span className={`ml-2 text-xs font-semibold px-2 py-0.5 rounded-full ${s.milestone.status === 'libere' ? 'bg-green-100 text-green-700' : s.milestone.status === 'annule' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700'}`}>
                    {s.milestone.status === 'libere' ? 'libéré' : s.milestone.status === 'annule' ? 'annulé' : 'en attente'}
                  </span>
                )}
                {isClient && s.type === 'jalon' && s.amount && (!s.milestone || s.milestone.status === 'en_attente') && payment?.status === 'sequestre' && (
                  <button
                    onClick={() => releaseMilestone.mutate(s.id)}
                    disabled={releaseMilestone.isPending}
                    className="ml-2 text-xs bg-brand-700 text-white px-2 py-0.5 rounded disabled:opacity-40"
                  >Libérer</button>
                )}
                <span className="block text-xs text-slate-400">{new Date(s.created_at).toLocaleString('fr-FR')} · {s.author_alias}</span>
              </div>
            </li>
          ))}
          {steps?.steps.length === 0 && <li className="text-sm text-slate-400">Aucune étape pour l'instant.</li>}
        </ol>
        {isProvider && (
          <div className="space-y-2 mt-4">
            <div className="flex flex-wrap gap-2">
              {['debut', 'preuve', 'en_route', 'livraison'].map((t) => (
                <button key={t} onClick={() => addStep.mutate({ type: t })} className="border rounded-lg px-3 py-1.5 text-sm hover:bg-slate-50">+ {t}</button>
              ))}
              <button onClick={() => genCode.mutate()} className="border rounded-lg px-3 py-1.5 text-sm hover:bg-slate-50">Générer code remise</button>
            </div>
            {m.demand?.type === 'construction' && (
              <div className="flex gap-2 items-center">
                <input
                  className="border rounded-lg px-3 py-1.5 text-sm w-44"
                  inputMode="numeric"
                  placeholder="Montant du jalon (FCFA)"
                  value={jalonAmount}
                  onChange={(e) => setJalonAmount(e.target.value)}
                />
                <button
                  onClick={() => addStep.mutate({ type: 'jalon', amount: Number(jalonAmount) })}
                  disabled={!jalonAmount || Number(jalonAmount) <= 0}
                  className="border rounded-lg px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
                >+ jalon</button>
                <span className="text-xs text-slate-400">jalon de paiement — libéré par le client après validation</span>
              </div>
            )}
          </div>
        )}
        {deliveryCode && <p className="mt-2 text-sm bg-amber-50 border border-amber-200 rounded p-2">Code de remise : <strong>{deliveryCode}</strong> — à communiquer au client de vive voix.</p>}
      </div>

      {/* Chat */}
      <div className="bg-white rounded-xl border p-4">
        <h2 className="font-semibold mb-3">Discussion</h2>
        <p className="text-xs text-slate-400 mb-3">Les coordonnées sont interdites et automatiquement masquées.</p>
        <div className="space-y-2 max-h-80 overflow-y-auto mb-3">
          {messages?.messages.map((msg) => (
            <div key={msg.id} className={`text-sm p-2 rounded-lg max-w-[85%] ${msg.user_id === user?.id ? 'bg-brand-50 ml-auto' : 'bg-slate-100'}`}>
              <span className="text-xs text-slate-400 block">{msg.author_alias}</span>
              {msg.body}
              {msg.was_filtered && <span className="text-xs text-amber-600 block">(élément masqué)</span>}
            </div>
          ))}
          <div ref={chatEnd} />
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); if (body.trim()) sendMessage.mutate(); }}
          className="flex gap-2"
        >
          <input className="flex-1 border rounded-lg px-3 py-2 text-sm" placeholder="Votre message…" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">Envoyer</button>
        </form>
      </div>
    </div>
  );
}
