import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getUser } from '../lib/session';

const TYPES = [
  { value: 'course', label: 'Course (courses, courses express…)' },
  { value: 'service', label: 'Service (démarches, réparations…)' },
  { value: 'maison', label: 'Maison vide (surveillance, entretien…)' },
  { value: 'construction', label: 'Construction / chantier' },
];

export default function NewDemand() {
  const [form, setForm] = useState({ type: 'course', title: '', description: '', budget_max: '', city: '', deadline: '', payload: '{}' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = getUser();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      let payload: unknown = undefined;
      if (form.payload.trim()) {
        payload = JSON.parse(form.payload);
      }
      await api('/demands', {
        method: 'POST',
        json: {
          type: form.type,
          title: form.title,
          description: form.description,
          budget_max: form.budget_max ? Number(form.budget_max) : null,
          city: form.city || null,
          deadline: form.deadline || null,
          payload,
        },
      });
      await qc.invalidateQueries({ queryKey: ['demands'] });
      navigate('/demands');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">Publier une demande</h1>
      <form onSubmit={submit} className="bg-white rounded-xl border p-5 space-y-3">
        <select className="w-full border rounded-lg px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="Titre" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea className="w-full border rounded-lg px-3 py-2" rows={4} placeholder="Description détaillée" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <div className="grid grid-cols-2 gap-3">
          <input className="border rounded-lg px-3 py-2" type="number" min={0} placeholder="Budget max (FCFA)" value={form.budget_max} onChange={(e) => setForm({ ...form, budget_max: e.target.value })} />
          <input className="border rounded-lg px-3 py-2" placeholder="Ville / quartier" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <input className="w-full border rounded-lg px-3 py-2" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
        <textarea className="w-full border rounded-lg px-3 py-2 font-mono text-xs" rows={3} placeholder='Champs spécifiques (JSON) ex: {"items":[{"name":"Riz","quantity":2}]}' value={form.payload} onChange={(e) => setForm({ ...form, payload: e.target.value })} />
        <p className="text-xs text-slate-400">Rappel : aucun numéro, e-mail ou réseau social ne sera accepté.</p>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button disabled={busy || user?.role !== 'client'} className="w-full bg-brand-700 text-white rounded-lg py-2 font-semibold disabled:opacity-50">
          {user?.role === 'client' ? 'Publier la demande' : 'Réservé aux clients'}
        </button>
      </form>
    </div>
  );
}
