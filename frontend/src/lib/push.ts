import { api } from './api';
import { getUser } from './session';

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(normalized);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

/**
 * F15 — souscrit l'appareil au Web Push (VAPID) si l'utilisateur est connecté
 * et si le navigateur supporte les notifications. Silencieux en cas d'échec.
 */
export async function subscribePush(): Promise<void> {
  try {
    if (!getUser()) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    if (Notification.permission === 'denied') return;

    const { public_key } = await api<{ public_key: string | null }>('/push/vapid');
    if (!public_key) return;

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;
    }

    // Le SW n'est enregistré que sur la page d'accueil : on s'assure qu'il existe.
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(public_key) as BufferSource,
    });

    const json = subscription.toJSON();
    await api('/push/subscriptions', {
      method: 'POST',
      json: {
        endpoint: json.endpoint,
        keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
      },
    });
  } catch {
    // Le push est un bonus : ne jamais bloquer l'usage de l'app.
  }
}
