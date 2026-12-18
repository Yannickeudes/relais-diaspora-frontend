import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { setSession, type SessionUser } from '../lib/session';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '', role: 'client' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api<{ token: string; user: SessionUser }>('/auth/register', { method: 'POST', json: form });
      setSession(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur d'inscription");
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      className="w-full border rounded-lg px-3 py-2"
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      {...props}
    />
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow p-6">
        <h1 className="text-xl font-bold text-brand-700 mb-6">Créer un compte</h1>
        <form onSubmit={submit} className="space-y-3">
          {field('name', { placeholder: 'Nom complet', required: true })}
          {field('email', { type: 'email', placeholder: 'E-mail', required: true })}
          {field('phone', { type: 'tel', placeholder: 'Téléphone (facultatif)' })}
          <select
            className="w-full border rounded-lg px-3 py-2"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="client">Je suis client</option>
            <option value="intervenant">Je suis intervenant (livreur, prestataire…)</option>
          </select>
          {field('password', { type: 'password', placeholder: 'Mot de passe (8+)', required: true, minLength: 8 })}
          {field('password_confirmation', { type: 'password', placeholder: 'Confirmer le mot de passe', required: true })}
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button disabled={busy} className="w-full bg-brand-700 text-white rounded-lg py-2 font-semibold disabled:opacity-50">
            S'inscrire
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Déjà inscrit ? <Link to="/login" className="text-brand-700 font-semibold">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
