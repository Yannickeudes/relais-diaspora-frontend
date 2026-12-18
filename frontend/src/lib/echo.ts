import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

(window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;

let echo: Echo<'reverb'> | null = null;

export function getEcho(): Echo<'reverb'> {
  if (!echo) {
    echo = new Echo({
      broadcaster: 'reverb',
      key: import.meta.env.VITE_REVERB_APP_KEY ?? 'local-key',
      wsHost: import.meta.env.VITE_REVERB_HOST ?? location.hostname,
      wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? (location.protocol === 'https:' ? 443 : 80)),
      wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
      forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? location.protocol.replace(':', '')) === 'https',
      enabledTransports: ['ws', 'wss'],
      authEndpoint: '/api/broadcasting/auth',
      auth: {
        headers: { Authorization: `Bearer ${localStorage.getItem('rd_token') ?? ''}` },
      },
    });
  }
  return echo;
}
