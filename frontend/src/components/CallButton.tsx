import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getUser } from '../lib/session';

interface CallToken {
  token: string;
  url: string;
  room: string;
}

/**
 * Appel audio dans l'application via LiveKit — aucun numéro échangé.
 * Le micro et l'installation PWA exigent HTTPS ou localhost.
 */
export default function CallButton({ missionId }: { missionId: number }) {
  const [room, setRoom] = useState<{ disconnect(): void } | null>(null);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'in-call' | 'error'>('idle');
  const [error, setError] = useState('');
  const user = getUser();

  const { data: tokenData } = useQuery({
    queryKey: ['call-token', missionId],
    queryFn: () => api<CallToken>(`/missions/${missionId}/call-token`),
    enabled: false, // chargé à la demande
  });

  const start = async () => {
    setStatus('connecting');
    setError('');
    try {
      const creds = tokenData ?? (await api<CallToken>(`/missions/${missionId}/call-token`));
      const { Room, RoomEvent } = await import('livekit-client');
      const r = new Room({ adaptiveStream: true, dynacast: true });
      await r.connect(creds.url, creds.token);
      await r.localParticipant.setMicrophoneEnabled(true);
      r.on(RoomEvent.Disconnected, () => { setRoom(null); setStatus('idle'); });
      setRoom(r);
      setStatus('in-call');
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error ? e.message : 'Appel impossible (HTTPS requis).');
    }
  };

  const stop = () => {
    room?.disconnect();
    setRoom(null);
    setStatus('idle');
  };

  return (
    <div className="flex items-center gap-2">
      {status === 'in-call' ? (
        <button onClick={stop} className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold animate-pulse">
          ● Raccrocher
        </button>
      ) : (
        <button onClick={start} disabled={status === 'connecting'} className="bg-brand-700 text-white px-3 py-1.5 rounded-lg text-sm font-semibold disabled:opacity-50">
          {status === 'connecting' ? 'Connexion…' : '📞 Appeler'}
        </button>
      )}
      {status === 'error' && <span className="text-xs text-red-600">{error}</span>}
      <span className="text-xs text-slate-400">{user?.public_alias}</span>
    </div>
  );
}
