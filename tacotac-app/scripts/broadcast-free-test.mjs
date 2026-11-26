// ══════════════════════════════════════════════════════════════
//  Campagne email « Teste Tacotac gratuitement » (26/11/2026)
//  À lancer SUR LE VPS, depuis /var/www/tacotac/tacotac-app :
//
//    node scripts/broadcast-free-test.mjs --dry            → compte les destinataires, n'envoie rien
//    node scripts/broadcast-free-test.mjs --test a@b.com   → envoie 1 exemplaire à cette adresse (non journalisé)
//    node scripts/broadcast-free-test.mjs --go [--limit N] → envoie pour de vrai
//
//  Destinataires : comptes sans abonnement (gratuits + premium expirés), jamais
//  désinscrits, et dont l'email n'a AUCUN abonnement Stripe actif / en essai / impayé.
//  Chaque envoi réussi est noté dans broadcast_sends → relancer le script reprend
//  là où il s'était arrêté, sans jamais envoyer 2 fois au même email.
//  Si Resend refuse pour cause de quota (offre gratuite : 100/jour), le script
//  s'arrête proprement : il suffit de le relancer le lendemain.
// ══════════════════════════════════════════════════════════════
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { DatabaseSync } from 'node:sqlite';
import Stripe from 'stripe';
import { unsubLink } from '../unsub.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), override: true });

const CAMPAIGN = 'free_test_2026_11';
const PUBLIC_URL = process.env.PUBLIC_URL || 'https://taco-tac.app';
const FROM = process.env.GIFT_FROM_EMAIL || 'Tacotac <onboarding@resend.dev>';
const CTA = `${PUBLIC_URL}/app?utm_source=email&utm_medium=broadcast&utm_campaign=${CAMPAIGN}`;
const SUBJECT = '🎁 Tacotac est maintenant gratuit à tester';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function html(email) {
  const unsub = unsubLink(PUBLIC_URL, email);
  return `<div style="background:#0b0b0b;padding:32px 14px;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:480px;margin:0 auto;">
    <div style="text-align:center;padding-bottom:20px;">
      <a href="${PUBLIC_URL}" style="text-decoration:none;">
        <img src="${PUBLIC_URL}/assets/icon-192.png" width="64" height="64" alt="Tacotac" style="border-radius:18px;border:0;display:inline-block;">
        <div style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-.3px;margin-top:10px;">Tacotac</div>
      </a>
    </div>
    <div style="background:#161616;border:1px solid #262626;border-radius:20px;padding:32px 28px;color:#F4EEE2;">
      <h1 style="font-size:24px;margin:0 0 12px;text-align:center;color:#fff;">Teste Tacotac <span style="color:#FF7A45;">gratuitement</span> 🎁</h1>
      <p style="color:#B5ABA0;font-size:15px;line-height:1.65;margin:0 0 16px;">Le renard a eu droit à une grosse mise à jour. Nouveauté : <b style="color:#fff;">ta 1re analyse est offerte</b>, avec la même IA que le Premium. Pas besoin de carte bancaire.</p>
      <div style="background:#0d0d0d;border:1px solid #262626;border-radius:14px;padding:16px 18px;color:#B5ABA0;font-size:14px;line-height:2;">
        <div>1. Ouvre la conv qui te bloque et fais un <b style="color:#fff;">screenshot</b></div>
        <div>2. Envoie-le au renard</div>
        <div>3. Reçois <b style="color:#fff;">3 réponses prêtes à envoyer</b> : classe, drôle ou spicy</div>
      </div>
      <p style="color:#B5ABA0;font-size:14px;line-height:1.6;margin:16px 0 0;">Et si t'accroches, le Premium mensuel est <b style="color:#fff;">gratuit pendant 3 jours</b>, annulable quand tu veux.</p>
      <a href="${CTA}" style="display:block;text-align:center;background:#FF5C00;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:16px;border-radius:13px;margin-top:26px;">Tester gratuitement →</a>
    </div>
    <p style="color:#6e6a66;font-size:11.5px;text-align:center;margin:18px 0 0;line-height:1.7;">Tacotac · ton coach dating IA<br>Tu reçois cet email car tu as un compte sur <a href="${PUBLIC_URL}" style="color:#8a8580;">taco-tac.app</a><br><a href="${unsub}" style="color:#8a8580;">Ne plus recevoir ces emails</a></p>
  </div></div>`;
}

function text(email) {
  return `Teste Tacotac gratuitement 🎁

Le renard a eu droit à une grosse mise à jour. Nouveauté : ta 1re analyse est offerte, avec la même IA que le Premium. Pas besoin de carte bancaire.

1. Ouvre la conv qui te bloque et fais un screenshot
2. Envoie-le au renard
3. Reçois 3 réponses prêtes à envoyer : classe, drôle ou spicy

Et si t'accroches, le Premium mensuel est gratuit pendant 3 jours, annulable quand tu veux.

Tester gratuitement : ${CTA}

—
Tu reçois cet email car tu as un compte sur taco-tac.app.
Ne plus recevoir ces emails : ${unsubLink(PUBLIC_URL, email)}`;
}

// Renvoie { ok } ou { ok:false, stop:true } si Resend bloque pour quota (inutile d'insister)
async function send(to) {
  const unsub = unsubLink(PUBLIC_URL, to);
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM, to, subject: SUBJECT, html: html(to), text: text(to),
        headers: {
          'List-Unsubscribe': `<${unsub}>, <mailto:contact@taco-tac.app?subject=desinscription>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        tags: [{ name: 'campaign', value: CAMPAIGN }],
      }),
    });
    if (r.ok) return { ok: true };
    const body = await r.text().catch(() => '');
    if (r.status === 429 && /quota/i.test(body)) return { ok: false, stop: true, why: body };
    if (r.status === 429) { await sleep(2000 * (attempt + 1)); continue; } // simple limite de débit
    return { ok: false, why: `${r.status} ${body.slice(0, 200)}` };
  }
  return { ok: false, why: 'rate limit persistant' };
}

async function recipients(db) {
  const now = Math.floor(Date.now() / 1000);
  const rows = db.prepare(`
    SELECT lower(trim(email)) AS email FROM accounts
    WHERE marketing_optout = 0
      AND (plan = 'free' OR (plan = 'premium' AND plan_expires_at IS NOT NULL AND plan_expires_at < ?))
      AND lower(trim(email)) NOT IN (SELECT email FROM broadcast_sends WHERE campaign = ?)
      AND lower(trim(email)) NOT IN (SELECT lower(email) FROM collaborators)
  `).all(now, CAMPAIGN).map((r) => r.email);

  // Filet de sécurité côté Stripe : la base peut être en retard sur un abonnement.
  const subscribed = new Set();
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  for (const status of ['active', 'trialing', 'past_due']) {
    for await (const s of stripe.subscriptions.list({ status, limit: 100, expand: ['data.customer'] })) {
      const e = s.customer?.email; if (e) subscribed.add(e.trim().toLowerCase());
    }
  }
  const seen = new Set();
  const list = rows.filter((e) => {
    if (!EMAIL_RE.test(e) || /\.test$/.test(e) || subscribed.has(e) || seen.has(e)) return false;
    seen.add(e); return true;
  });
  return { list, excludedSubscribers: rows.filter((e) => subscribed.has(e)).length, stripeSubs: subscribed.size };
}

async function main() {
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY absente');
  const testTo = val('--test');
  if (testTo) {
    const r = await send(testTo);
    console.log(r.ok ? `✓ test envoyé à ${testTo}` : `✗ échec test : ${r.why}`);
    return;
  }
  const db = new DatabaseSync(path.join(ROOT, 'tacotac.db'));
  db.exec('PRAGMA busy_timeout = 5000');
  const { list, excludedSubscribers, stripeSubs } = await recipients(db);
  console.log(`Destinataires restants : ${list.length} (abonnés Stripe exclus : ${excludedSubscribers}, abonnements Stripe en cours : ${stripeSubs})`);
  if (!flag('--go')) { console.log('Mode --dry : rien envoyé.'); return; }

  const limit = Number(val('--limit')) || Infinity;
  const mark = db.prepare('INSERT OR IGNORE INTO broadcast_sends (campaign, email, sent_at) VALUES (?, ?, ?)');
  let sent = 0, failed = 0;
  for (const email of list.slice(0, limit)) {
    const r = await send(email);
    if (r.ok) { mark.run(CAMPAIGN, email, Math.floor(Date.now() / 1000)); sent++; }
    else if (r.stop) { console.log(`⏸  Quota Resend atteint après ${sent} envois — relance demain. (${r.why.slice(0, 160)})`); break; }
    else { failed++; console.log(`✗ ${email} : ${r.why}`); }
    if ((sent + failed) % 50 === 0) console.log(`… ${sent} envoyés, ${failed} échecs`);
    await sleep(550); // Resend : 2 requêtes/s max par défaut
  }
  const left = db.prepare('SELECT count(*) n FROM broadcast_sends WHERE campaign = ?').get(CAMPAIGN).n;
  console.log(`Terminé : ${sent} envoyés, ${failed} échecs. Total campagne : ${left}.`);
}

main().catch((e) => { console.error('ERREUR', e?.message || e); process.exit(1); });
