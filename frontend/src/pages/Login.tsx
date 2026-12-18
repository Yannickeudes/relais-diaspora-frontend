import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { setSession, type SessionUser } from '../lib/session';

export default function Login() {
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const finish = (data: { token: string; user: SessionUser }) => {
    setSession(data.token, data.user);
    navigate('/');
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      finish(await api('/auth/login', { method: 'POST', json: { email, password } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      finish(await api('/auth/otp/verify', { method: 'POST', json: { email, code } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code invalide');
    } finally {
      setBusy(false);
    }
  };

  const requestOtp = async () => {
    await api('/auth/otp/request', { method: 'POST', json: { email } });
    alert('Si le compte existe, un code a été envoyé (simulé).');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow p-6">
        <h1 className="text-xl font-bold text-brand-700 mb-1">Relais Diaspora</h1>
        <p className="text-sm text-slate-500 mb-6">Services au pays, sans échange de contacts.</p>

        <div className="flex gap-2 mb-4 text-sm">
          <button onClick={() => setMode('password')} className={`flex-1 py-2 rounded ${mode === 'password' ? 'bg-brand-700 text-white' : 'bg-slate-100'}`}>Mot de passe</button>
          <button onClick={() => setMode('otp')} className={`flex-1 py-2 rounded ${mode === 'otp' ? 'bg-brand-700 text-white' : 'bg-slate-100'}`}>Code OTP</button>
        </div>

        {mode === 'password' ? (
          <form onSubmit={submitPassword} className="space-y-3">
            <input className="w-full border rounded-lg px-3 py-2" type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="w-full border rounded-lg px-3 py-2" type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button disabled={busy} className="w-full bg-brand-700 text-white rounded-lg py-2 font-semibold disabled:opacity-50">Se connecter</button>
          </form>
        ) : (
          <form onSubmit={submitOtp} className="space-y-3">
            <input className="w-full border rounded-lg px-3 py-2" type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="w-full border rounded-lg px-3 py-2" inputMode="numeric" maxLength={6} placeholder="Code à 6 chiffres" value={code} onChange={(e) => setCode(e.target.value)} required />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button type="button" onClick={requestOtp} className="w-full text-brand-700 text-sm underline">Recevoir un code</button>
            <button disabled={busy} className="w-full bg-brand-700 text-white rounded-lg py-2 font-semibold disabled:opacity-50">Vérifier</button>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-slate-500">
          Pas de compte ? <Link to="/register" className="text-brand-700 font-semibold">S'inscrire</Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-400">
          Démo : client@demo.relais / Demo2026!
        </p>
      </div>
    </div>
  );
}
