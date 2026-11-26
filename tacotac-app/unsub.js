// ══════════════════════════════════════════════════════════════
//  Lien de désinscription des emails marketing (campagnes).
//  Partagé entre server.js (route /desinscription) et les scripts
//  d'envoi (scripts/*.mjs) : la signature doit être identique des deux côtés.
//  Signé avec COOKIE_SECRET → impossible de désinscrire quelqu'un d'autre
//  en devinant l'URL.
// ══════════════════════════════════════════════════════════════
import { createHmac, timingSafeEqual } from 'node:crypto';

const secret = () => process.env.COOKIE_SECRET || 'dev-secret-change-me';
const norm = (email) => String(email || '').trim().toLowerCase();

export function unsubToken(email) {
  return createHmac('sha256', secret()).update('unsub:' + norm(email)).digest('base64url').slice(0, 24);
}

export function unsubLink(publicUrl, email) {
  return `${publicUrl}/desinscription?e=${encodeURIComponent(norm(email))}&s=${unsubToken(email)}`;
}

export function checkUnsubToken(email, token) {
  const a = Buffer.from(unsubToken(email));
  const b = Buffer.from(String(token || ''));
  return a.length === b.length && timingSafeEqual(a, b);
}
