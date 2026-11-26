// ══════════════════════════════════════════════════════════════
//  Pages SEO « Que répondre à… » — /repondre et /repondre/:slug
//  + /sitemap.xml et /robots.txt
//
//  Pourquoi : Google est la 1re source de visiteurs de Tacotac (bien avant
//  TikTok). Chaque page cible une recherche réelle (« que répondre à haha »,
//  « que répondre à tu fais quoi ce week-end »…) et renvoie vers l'app.
//
//  Contenu : seo/pages.json (généré par scripts/gen-seo-pages.mjs avec le
//  vrai moteur de l'app) filtré par seo/curation.json (sélection manuelle).
//  Rendu côté serveur, HTML statique, zéro JS requis pour lire la page.
// ══════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const TONES = [
  { key: 'classe', label: 'Classe', emoji: '🎩', hint: 'posé, il propose du concret' },
  { key: 'drole', label: 'Drôle', emoji: '😂', hint: 'la vanne qui détend' },
  { key: 'spicy', label: 'Spicy', emoji: '🌶️', hint: 'la tension assumée' },
  { key: 'romantique', label: 'Romantique', emoji: '🌹', hint: 'sincère et imagé', premium: true },
  { key: 'mystere', label: 'Mystère', emoji: '🎭', hint: 'en dit peu, donne envie', premium: true },
];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function loadPages() {
  const raw = JSON.parse(fs.readFileSync(path.join(DIR, 'seo', 'pages.json'), 'utf8'));
  const cur = JSON.parse(fs.readFileSync(path.join(DIR, 'seo', 'curation.json'), 'utf8'));
  const pages = [];
  for (const [slug, pick] of Object.entries(cur)) {
    if (slug.startsWith('_') || !raw[slug]) continue;
    const p = raw[slug];
    const replies = {};
    for (const t of TONES) replies[t.key] = (pick[t.key] || []).map((i) => p.replies[t.key]?.[i]).filter(Boolean);
    const count = Object.values(replies).reduce((n, a) => n + a.length, 0);
    pages.push({ ...p, replies, count });
  }
  return pages;
}

const HEAD = (title, desc, url, extra = '') => `<!doctype html><html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#17120E">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="https://taco-tac.app/og-image.png"><meta property="og:locale" content="fr_FR">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icon-192.png"><link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="preconnect" href="https://api.fontshare.com" crossorigin>
<link href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&f[]=general-sans@400,500,600,700&display=swap" rel="stylesheet">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-14KLWFZXYY"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-14KLWFZXYY');</script>
<style>
:root{--ink:#17120E;--cream:#F4EEE2;--paper:#FBF7EF;--orange:#FF5A1F;--orange-d:#C4400F;--muted:#8A7F70;--muted-d:#9C9082}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#0d0a08;color:var(--ink);font-family:'General Sans',system-ui,sans-serif}
a{color:inherit}
.col{max-width:520px;margin:0 auto;background:var(--cream);min-height:100vh;box-shadow:0 0 120px rgba(0,0,0,.6)}
.nav{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:11px 16px;background:rgba(13,10,8,.92);backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,255,255,.08)}
.brand{display:flex;align-items:center;gap:9px;color:var(--cream);text-decoration:none;font-family:'Clash Display',sans-serif;font-weight:600;font-size:16px}
.brand img{width:26px;height:26px;object-fit:contain}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--orange);color:#fff;font-weight:600;text-decoration:none;border-radius:12px;box-shadow:0 6px 18px rgba(216,67,14,.35)}
.nav .btn{font-size:13px;padding:9px 15px;border-radius:11px}
.hero{background:var(--ink);color:var(--cream);padding:30px 18px 28px;position:relative;overflow:hidden}
.hero:before{content:"";position:absolute;top:-80px;right:-90px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(255,90,31,.35),transparent 68%);filter:blur(30px)}
.crumb{position:relative;font-size:12px;color:var(--muted-d);margin:0 0 12px}.crumb a{text-decoration:none;color:#FF9A70}
h1{position:relative;font-family:'Clash Display',sans-serif;font-weight:700;font-size:clamp(28px,8vw,38px);line-height:1.02;letter-spacing:-.02em;margin:0 0 10px}
h1 q{color:var(--orange);quotes:"« " " »"}
.lead{position:relative;color:var(--muted-d);font-size:15px;line-height:1.5;margin:0}
.dm{position:relative;margin:22px 0 0;background:#000;border:1px solid #262626;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:6px}
.dm .in,.dm .out{max-width:82%;padding:9px 13px;border-radius:18px;font-size:14px;line-height:1.35}
.dm .in{align-self:flex-start;background:#262626;color:#fff}
.dm .out{align-self:flex-end;background:linear-gradient(135deg,#7b2ff7,#c13584);color:#fff}
.dm .last{outline:2px solid var(--orange);outline-offset:2px}
.dm .note{align-self:flex-end;color:#8e8e8e;font-size:12px;font-style:italic}
main{padding:8px 18px 40px}
h2{font-family:'Clash Display',sans-serif;font-weight:600;font-size:23px;letter-spacing:-.01em;margin:30px 0 10px}
p{line-height:1.6}
.box{background:var(--paper);border:1px solid rgba(23,18,14,.1);border-radius:18px;padding:16px 18px}
.rule{background:var(--ink);color:var(--cream);border-radius:18px;padding:16px 18px;font-weight:600;line-height:1.5}
.rule span{display:block;color:#FF9A70;font-size:11px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:5px}
.tone{margin:14px 0 0}
.tone h3{display:flex;align-items:center;gap:8px;font-size:15px;margin:0 0 8px}
.tone h3 small{font-weight:500;color:var(--muted);font-size:12.5px}
.tag{background:rgba(255,90,31,.14);color:var(--orange-d);font-size:10.5px;font-weight:700;border-radius:99px;padding:3px 8px;letter-spacing:.04em}
.rep{display:flex;align-items:flex-start;gap:10px;background:#fff;border:1px solid rgba(23,18,14,.09);border-radius:14px;padding:12px 14px;margin-top:8px;font-size:15px;line-height:1.45}
.rep q{flex:1;quotes:none}
.cp{flex-shrink:0;border:1px solid rgba(23,18,14,.14);background:var(--paper);border-radius:9px;padding:5px 9px;font:600 12px 'General Sans',sans-serif;color:var(--ink);cursor:pointer}
ul.err{margin:0;padding:0;list-style:none}ul.err li{position:relative;padding:0 0 10px 26px;line-height:1.5}
ul.err li:before{content:"✕";position:absolute;left:0;top:0;color:var(--orange-d);font-weight:700}
.cta{margin:30px 0 0;background:var(--orange);color:#fff;border-radius:22px;padding:24px 20px;text-align:center;position:relative;overflow:hidden}
.cta h2{margin:0 0 6px;color:#fff}.cta p{margin:0 0 16px;color:rgba(255,255,255,.92);font-size:14.5px}
.cta .btn{background:var(--ink);box-shadow:0 10px 24px rgba(0,0,0,.25);padding:15px 22px;font-size:16px;width:100%}
.cta small{display:block;margin-top:10px;color:rgba(255,255,255,.85);font-size:12px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.chip{display:block;background:var(--paper);border:1px solid rgba(23,18,14,.1);border-radius:14px;padding:12px;text-decoration:none;font-size:13.5px;font-weight:600;line-height:1.3}
.chip span{display:block;color:var(--muted);font-weight:500;font-size:12px;margin-top:3px}
.foot{color:var(--muted);font-size:12px;line-height:1.6;margin-top:28px}
footer{background:var(--ink);color:#5C5348;text-align:center;font-size:12px;padding:26px 16px}
footer a{color:#9C9082;text-decoration:none;margin:0 6px}
</style>${extra}</head><body><div class="col">
<nav class="nav"><a class="brand" href="/"><img src="/assets/fox_full.png" alt="">Tacotac</a><a class="btn" href="/app?utm_source=seo&amp;utm_medium=organic&amp;utm_campaign=nav">Essayer</a></nav>`;

const FOOT = `<footer><a href="/">Accueil</a>·<a href="/repondre">Que répondre à…</a>·<a href="/privacy.html">Confidentialité</a>·<a href="/terms.html">CGU</a><br><br>© 2026 Tacotac · Fait en France</footer></div>
<script>document.addEventListener('click',function(e){var b=e.target.closest('.cp');if(!b)return;var t=b.previousElementSibling.textContent;function ok(){b.textContent='Copié ✓';setTimeout(function(){b.textContent='Copier'},1500)}if(navigator.clipboard){navigator.clipboard.writeText(t).then(ok,ok)}else{ok()}try{gtag('event','seo_copy')}catch(_){}});</script>
</body></html>`;

function renderPage(p, all, base) {
  const url = `${base}/repondre/${p.slug}`;
  const q = /[?？]\s*$/.test(p.last) ? '' : ' ?'; // pas de « ? » doublé quand son message finit déjà par « ? »
  const title = `Que répondre à « ${p.last} »${q} (${p.count} exemples) | Tacotac`;
  const desc = `Elle t'a écrit « ${p.last} » et tu sèches ? ${p.regle} ${p.count} exemples de réponses (classe, drôle, spicy…) prêtes à copier.`;
  const ctaLink = `/app?utm_source=seo&utm_medium=organic&utm_campaign=repondre-${p.slug}`;
  const bubbles = p.context.map(([who, t]) => (t.startsWith('[')
    ? `<div class="note">${esc(t.replace(/^\[|\]$/g, ''))}</div>`
    : `<div class="${who === 'moi' ? 'out' : 'in'}">${esc(t)}</div>`)).join('') + `<div class="in last">${esc(p.last)}</div>`;
  const tones = TONES.filter((t) => p.replies[t.key].length).map((t) => `<div class="tone"><h3>${t.emoji} ${t.label} ${t.premium ? '<span class="tag">PREMIUM</span>' : ''}<small>${t.hint}</small></h3>${
    p.replies[t.key].map((r) => `<div class="rep"><q>${esc(r)}</q><button class="cp" type="button">Copier</button></div>`).join('')}</div>`).join('');
  const others = all.filter((o) => o.slug !== p.slug);
  const start = all.indexOf(p);
  const related = [...others.slice(start), ...others.slice(0, start)].slice(0, 6);
  const ld = [{
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: [{ '@type': 'Question', name: `Que répondre à « ${p.last} »${q}`, acceptedAnswer: { '@type': 'Answer', text: `${p.regle} Exemple : « ${p.replies.classe[0] || p.replies.drole[0]} »` } }],
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tacotac', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: 'Que répondre à…', item: `${base}/repondre` },
      { '@type': 'ListItem', position: 3, name: `« ${p.last} »`, item: url },
    ],
  }];
  return HEAD(title, desc, url, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`) + `
<header class="hero">
  <p class="crumb"><a href="/repondre">Que répondre à…</a> › ${esc(p.titre_court)}</p>
  <h1>Que répondre à <q>${esc(p.last)}</q>${q ? "&nbsp;?" : ""}</h1>
  <p class="lead">${p.count} réponses prêtes à copier, dans 5 tons. Choisis celle qui te ressemble.</p>
  <div class="dm" aria-label="Exemple de conversation">${bubbles}</div>
</header>
<main>
  <h2>Ce que ça veut souvent dire</h2>
  <p class="box">${esc(p.decodage)}</p>
  <div class="rule"><span>La règle d'or</span>${esc(p.regle)}</div>
  <h2>${p.count} réponses à envoyer</h2>
  ${tones}
  <h2>Les erreurs à éviter</h2>
  <ul class="err">${p.erreurs.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
  <section class="cta">
    <h2>Ta conv est différente ?</h2>
    <p>Envoie le screenshot de TA conversation : le renard lit tout le contexte et t'écrit 3 réponses sur mesure.</p>
    <a class="btn" href="${ctaLink}">Essayer gratuitement ⚡</a>
    <small>1re analyse offerte · Sans carte bancaire</small>
  </section>
  <h2>D'autres messages qui bloquent</h2>
  <div class="grid">${related.map((o) => `<a class="chip" href="/repondre/${o.slug}">« ${esc(o.last)} »<span>${o.count} réponses</span></a>`).join('')}</div>
  <p class="foot">Exemples générés par l'IA de Tacotac (le même moteur que l'app), à partir de la conversation affichée en haut, puis sélectionnés par l'équipe. Dans l'app, les réponses sont écrites pour ta propre conversation. Mis à jour le ${p.generated_at.split('-').reverse().join('/')}.</p>
</main>` + FOOT;
}

function renderIndex(all, base) {
  const url = `${base}/repondre`;
  const title = 'Que répondre à… ? Les messages qui bloquent en DM | Tacotac';
  const desc = `« haha », « ok », « tu fais quoi ce week-end ? »… ${all.length} messages de dating qui font sécher, avec des réponses prêtes à copier en 5 tons.`;
  return HEAD(title, desc, url) + `
<header class="hero">
  <p class="crumb"><a href="/">Tacotac</a> › Que répondre à…</p>
  <h1>Que répondre à… ?</h1>
  <p class="lead">Les messages qui font sécher tout le monde en DM, avec des réponses prêtes à copier : classe, drôle, spicy, romantique, mystère.</p>
</header>
<main>
  <h2>Choisis son message</h2>
  <div class="grid">${all.map((o) => `<a class="chip" href="/repondre/${o.slug}">« ${esc(o.last)} »<span>${esc(o.titre_court)} · ${o.count} réponses</span></a>`).join('')}</div>
  <section class="cta">
    <h2>Son message n'est pas dans la liste ?</h2>
    <p>Envoie le screenshot de ta conv : le renard t'écrit 3 réponses sur mesure en quelques secondes.</p>
    <a class="btn" href="/app?utm_source=seo&amp;utm_medium=organic&amp;utm_campaign=repondre-index">Essayer gratuitement ⚡</a>
    <small>1re analyse offerte · Sans carte bancaire</small>
  </section>
</main>` + FOOT;
}

export function createSeoRouter({ publicUrl = 'https://taco-tac.app' } = {}) {
  const base = publicUrl.replace(/\/$/, '');
  const all = loadPages();
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const router = express.Router();
  const cache = 'public, max-age=3600';

  router.get('/repondre', (req, res) => res.set('Cache-Control', cache).type('html').send(renderIndex(all, base)));
  router.get('/repondre/:slug', (req, res, next) => {
    const p = bySlug.get(req.params.slug);
    if (!p) return next();
    res.set('Cache-Control', cache).type('html').send(renderPage(p, all, base));
  });
  router.get('/robots.txt', (req, res) => res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /partner\nDisallow: /collab\nDisallow: /videos\nDisallow: /desinscription\n\nSitemap: ${base}/sitemap.xml\n`));
  router.get('/sitemap.xml', (req, res) => {
    const urls = [
      { loc: `${base}/`, pri: '1.0' }, { loc: `${base}/app`, pri: '0.8' }, { loc: `${base}/repondre`, pri: '0.9' },
      ...all.map((p) => ({ loc: `${base}/repondre/${p.slug}`, pri: '0.7', mod: p.generated_at })),
      { loc: `${base}/privacy.html`, pri: '0.2' }, { loc: `${base}/terms.html`, pri: '0.2' },
    ];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
      urls.map((u) => `  <url><loc>${u.loc}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ''}<priority>${u.pri}</priority></url>`).join('\n')}\n</urlset>\n`);
  });
  return { router, pages: all };
}
