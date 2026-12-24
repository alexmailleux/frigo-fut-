/**
 * push-client.js — v0.9
 * Abonnement de CE téléphone aux notifications (API Push du navigateur).
 */

// Clé publique VAPID (pas secrète). La clé privée est un secret Supabase (VAPID_PRIVATE_KEY).
// Doit rester identique à celle de supabase/functions/notify-list/index.ts.
export const VAPID_PUBLIC_KEY =
  'BBn_0YFpdX9BD8HrDjxq4HwylFUwFhJsr66paYL6AiJNb2C5D6HFROVXRo-iRxHVwIal-qXBQj_tTdvBiDkxWKM';

export function keyToBytes(base64url) {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export function pushSupported() {
  return typeof window !== 'undefined'
    && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function registration() {
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

/** 'unsupported' | 'denied' | 'off' | 'on' */
export async function pushState() {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  return (await currentSubscription()) ? 'on' : 'off';
}

const toRow = (sub) => {
  const { endpoint, keys } = sub.toJSON();
  return { endpoint, p256dh: keys.p256dh, auth_key: keys.auth };
};

async function subscribe() {
  const reg = await registration();
  return (await reg.pushManager.getSubscription())
    || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY) });
}

/** À appeler depuis un appui sur un bouton (la demande d'autorisation l'exige). */
export async function enablePush(store) {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  let sub = await subscribe();
  try {
    await store.savePushSubscription(toRow(sub));
  } catch (e) {
    // Abonnement resté au nom d'un autre compte sur ce téléphone : on en crée un neuf.
    await sub.unsubscribe();
    sub = await subscribe();
    await store.savePushSubscription(toRow(sub));
  }
  return true;
}

/** Au démarrage : réenregistre l'abonnement existant (il peut avoir changé ou été nettoyé). */
export async function resyncPush(store) {
  if ((await pushState()) !== 'on') return;
  await store.savePushSubscription(toRow(await currentSubscription()));
}

export async function disablePush(store) {
  const sub = await currentSubscription();
  if (!sub) return;
  try {
    await store.deletePushSubscription(sub.endpoint);
  } finally {
    // Même hors ligne, ce téléphone cesse de recevoir ; la ligne restante est nettoyée au prochain envoi.
    await sub.unsubscribe();
  }
}
