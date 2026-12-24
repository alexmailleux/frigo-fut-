// Edge Function « notify-list » (v0.9) : envoie une notification Web Push.
//
//   { names: [...] }              -> aux AUTRES membres du foyer de l'appelant
//   { test: true, endpoint }      -> au seul téléphone de l'appelant (bouton « essai »)
//   GET                           -> état de la clé d'envoi (aucune donnée)
//
// Déployée avec verify_jwt = false : l'appelant est vérifié ici (auth.getUser), et le foyer est
// toujours relu dans la base — jamais reçu du téléphone.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";
import { createECDH } from "node:crypto";
import { Buffer } from "node:buffer";
import { addedMessage, cleanNames } from "./message.js";

// Identique à VAPID_PUBLIC_KEY de js/push-client.js (clé publique, pas secrète).
const VAPID_PUBLIC_KEY =
  "BBn_0YFpdX9BD8HrDjxq4HwylFUwFhJsr66paYL6AiJNb2C5D6HFROVXRo-iRxHVwIal-qXBQj_tTdvBiDkxWKM";
const CONTACT = "https://frigo-fute.netlify.app";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

/** 'ok' | 'absente' | 'incoherente' (la clé privée ne correspond pas à la clé publique). */
function keyState(privateKey: string): string {
  if (!privateKey) return "absente";
  try {
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(Buffer.from(privateKey, "base64url"));
    return ecdh.getPublicKey().toString("base64url") === VAPID_PUBLIC_KEY ? "ok" : "incoherente";
  } catch {
    return "incoherente";
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const privateKey = (Deno.env.get("VAPID_PRIVATE_KEY") || "").trim();
  if (req.method === "GET") return reply({ cle: keyState(privateKey) });
  if (req.method !== "POST") return reply({ error: "methode" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth?.user) return reply({ error: "non_connecte" }, 401);
  const userId = auth.user.id;

  const state = keyState(privateKey);
  if (state !== "ok") return reply({ error: `cle_${state}` }, 500);

  const body = await req.json().catch(() => ({}));
  let recipients: string[] = [userId];
  let message = "Essai réussi : ce téléphone recevra les ajouts à la liste.";

  if (!body.test) {
    const names = cleanNames(body.names);
    if (!names.length) return reply({ sent: 0 });
    const { data: me, error: meError } = await admin
      .from("profiles").select("first_name, family_id").eq("id", userId).maybeSingle();
    if (meError) return reply({ error: "base" }, 500);
    if (!me?.family_id) return reply({ sent: 0 });
    const { data: others, error: othersError } = await admin
      .from("profiles").select("id").eq("family_id", me.family_id).neq("id", userId);
    if (othersError) return reply({ error: "base" }, 500);
    recipients = (others || []).map((p) => p.id);
    message = addedMessage((me.first_name || "").trim() || "Quelqu'un", names);
  }
  if (!recipients.length) return reply({ sent: 0 });

  let query = admin.from("push_subscriptions").select("endpoint, p256dh, auth_key").in("user_id", recipients);
  if (body.test) query = query.eq("endpoint", String(body.endpoint || ""));
  const { data: subs, error: subsError } = await query;
  if (subsError) return reply({ error: "base" }, 500);

  webpush.setVapidDetails(CONTACT, VAPID_PUBLIC_KEY, privateKey);
  const payload = JSON.stringify({ title: "Frigo Futé", body: message });
  let sent = 0;
  let failed = 0;
  await Promise.all((subs || []).map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } },
        payload,
        { TTL: 12 * 3600, urgency: "high" },
      );
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      // Téléphone désabonné (app désinstallée, autorisation retirée) : on oublie l'abonnement.
      if (status === 404 || status === 410) {
        await admin.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      } else {
        failed++;
        console.error("envoi refusé", status, (e as Error).message);
      }
    }
  }));
  return reply({ sent, failed });
});
