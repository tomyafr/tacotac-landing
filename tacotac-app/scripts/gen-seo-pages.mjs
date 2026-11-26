// ══════════════════════════════════════════════════════════════
//  Génère le contenu des pages SEO « Que répondre à… » (/repondre/:slug)
//  avec le VRAI moteur de Tacotac (même prompt système, même fonction
//  que l'app) → les exemples publiés sont de vraies sorties de l'app.
//
//    node scripts/gen-seo-pages.mjs            → génère les situations manquantes
//    node scripts/gen-seo-pages.mjs --force    → régénère tout
//
//  Sortie : seo/pages.json (versionné, relu avant publication).
//  Les prompts sont lus directement dans server.js (lignes REPLY_FUNCTION →
//  fin de SYSTEM_PROMPT) : pas de copie qui divergerait avec le temps.
// ══════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), override: true });
const OUT = path.join(ROOT, 'seo', 'pages.json');
const MODEL = process.env.OPENAI_MODEL_PREMIUM || 'gpt-4.1-mini';

// ── Extraction des prompts de server.js ──
const src = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
const start = src.indexOf('const REPLY_FUNCTION = {');
const endMarker = 'Réponds UNIQUEMENT via la fonction proposer_repliques.`;';
const end = src.indexOf(endMarker, start) + endMarker.length;
if (start < 0 || end < endMarker.length) throw new Error('prompts introuvables dans server.js');
const ctx = {};
vm.runInNewContext(src.slice(start, end) + '\n;this.out={SYSTEM_PROMPT,PREMIUM_TONES_INSTRUCTION,replyFunctionFor};', ctx);
const { SYSTEM_PROMPT, PREMIUM_TONES_INSTRUCTION, replyFunctionFor } = ctx.out;

// ── Les situations : [slug, son dernier message, contexte avant (gauche=elle, droite=moi)] ──
const SITUATIONS = [
  ['tu-fais-quoi-ce-week-end', 'Tu fais quoi ce week-end ?', [['moi', 'alors cette semaine, survie ou victoire ?'], ['elle', 'survie de justesse 😅']]],
  ['haha', 'haha', [['moi', "j'ai une théorie : les gens qui mettent l'ananas sur la pizza sont dangereux"]]],
  ['mdr', 'mdrr', [['moi', "jte préviens je suis nul en photos, la 3e c'était un accident"]]],
  ['et-toi', 'et toi ?', [['moi', 'tu fais quoi dans la vie ?'], ['elle', 'je suis en école de commerce, je finis en juin']]],
  ['tu-cherches-quoi-ici', 'tu cherches quoi ici ?', [['moi', 'salut, ton sourire sur la 2e photo est illégal']]],
  ['ok', 'ok', [['moi', "je t'emmène dans le meilleur bar à cocktails de la ville, tu me diras merci"]]],
  ['bonne-nuit', 'bonne nuit 😴', [['moi', 'bon je te laisse dormir, tu bosses tôt demain non ?'], ['elle', 'ouiii 7h 😩']]],
  ['tu-fais-quoi-dans-la-vie', 'tu fais quoi dans la vie toi ?', [['moi', 'salut ! ta photo au ski, tu gères ou tu fais semblant ?'], ['elle', 'je fais semblant 😂']]],
  ['je-suis-occupee', "désolée je suis super occupée en ce moment", [['moi', 'on se fait un verre cette semaine ?']]],
  ['pas-dispo-cette-semaine', "cette semaine c'est mort pour moi", [['moi', 'jeudi soir, un verre, toi et moi ?']]],
  ['pourquoi-tu-mas-like', "pourquoi tu m'as liké ?", [['elle', 'salut']]],
  ['tu-parles-a-beaucoup-de-filles', 'tu parles à beaucoup de filles ici ?', [['moi', 'tu me fais rire toi, sérieux']]],
  ['raconte-moi-un-truc-sur-toi', 'raconte moi un truc sur toi', [['moi', 'bon, interrogatoire terminé de mon côté, à toi']]],
  ['tu-es-d-ou', "t'es d'où ?", [['moi', 'hello, toi aussi tu swipes au lieu de dormir ?']]],
  ['tu-me-fais-rire', 'tu me fais trop rire 😂', [['moi', "j'ai raté mon train, mon café et ma vie, mais j'ai trouvé une place de parking en bas de chez moi donc journée réussie"]]],
  ['on-se-connait', 'on se connaît ?', [['moi', 'ta story au concert, tu étais devant la scène ou tu as zoomé ?']]],
  ['je-suis-fatiguee', 'je suis crevée là', [['moi', 'alors cette journée ?']]],
  ['jaime-pas-parler-par-message', "j'aime pas trop parler par message", [['moi', "t'es plutôt pizza ou sushi ?"]]],
  ['reponse-a-ma-story', '😂😂', [['moi', '[il a posté une story de lui qui rate une pâte à crêpes]']]],
  ['tu-es-mignon', "t'es mignon", [['moi', 'bon dis moi un truc que personne sait sur toi']]],
  ['on-se-voit-quand', 'on se voit quand du coup ?', [['moi', 'ça te dit de continuer cette conversation autour d\'un verre ?'], ['elle', 'grave']]],
  ['tes-un-charmeur', "t'es un charmeur toi 😏", [['moi', "ta bio dit que tu cuisines bien, j'exige une preuve"]]],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function chat(body) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (r.ok) return r.json();
    const t = await r.text(); console.warn('openai', r.status, t.slice(0, 200)); await sleep(2000 * (i + 1));
  }
  throw new Error('OpenAI indisponible');
}

function transcript(context, last) {
  const lines = [...context, ['elle', last]].map(([who, t]) => (who === 'moi' ? `DROITE (moi, le client) : ${t}` : `GAUCHE (elle, la cible) : ${t}`));
  return `Pas de screenshot cette fois : voici la TRANSCRIPTION exacte de la conv, dans l'ordre. RAPPEL : DROITE = MOI, ton client — GAUCHE = la personne que je veux séduire.\n\n${lines.join('\n')}\n\nÉcris 3 relances par ton que MOI j'envoie, en réponse à son DERNIER message (« ${last} »).`;
}

async function replies(context, last) {
  const tool = replyFunctionFor(true);
  const res = await chat({
    model: MODEL, max_tokens: 2600,
    messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: transcript(context, last) + PREMIUM_TONES_INSTRUCTION }],
    tools: [tool], tool_choice: { type: 'function', function: { name: tool.function.name } },
  });
  const out = JSON.parse(res.choices[0].message.tool_calls[0].function.arguments);
  const pick = (k) => (Array.isArray(out[k]) ? out[k].filter((s) => typeof s === 'string' && s.trim()).slice(0, 3) : []);
  return { classe: pick('classe'), drole: pick('drole'), spicy: pick('spicy'), romantique: pick('romantique'), mystere: pick('mystere') };
}

async function editorial(last, context) {
  const res = await chat({
    model: MODEL, max_tokens: 900, response_format: { type: 'json_object' },
    messages: [{
      role: 'system',
      content: "Tu es Tacotac, coach dating français, ton direct, tutoiement, phrases courtes, zéro blabla, jamais vulgaire, jamais manipulateur ni irrespectueux. Tu réponds en JSON strict.",
    }, {
      role: 'user',
      content: `Situation en DM dating : elle vient d'écrire « ${last} ». Contexte avant : ${context.map(([w, t]) => `${w === 'moi' ? 'lui' : 'elle'} : « ${t} »`).join(' / ')}.
Rends un JSON : {
 "titre_court": "<reformulation de son message en 2 à 6 mots, pour un titre>",
 "decodage": "<3 à 4 phrases : ce que ce message veut souvent dire, sans prétendre lire dans les pensées, et ce qui se joue à ce moment de la conv>",
 "erreurs": ["<erreur fréquente 1, 1 phrase>", "<erreur 2>", "<erreur 3>"],
 "regle": "<la règle d'or pour répondre ici, 1 phrase percutante>"
}`,
    }],
  });
  return JSON.parse(res.choices[0].message.content);
}

async function main() {
  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY absente');
  const force = process.argv.includes('--force');
  const db = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  for (const [slug, last, context] of SITUATIONS) {
    if (db[slug] && !force) continue;
    process.stdout.write(`… ${slug} `);
    const [r, e] = await Promise.all([replies(context, last), editorial(last, context)]);
    db[slug] = { slug, last, context, replies: r, ...e, generated_at: new Date().toISOString().slice(0, 10) };
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(db, null, 2));
    console.log('✓');
  }
  console.log(`${Object.keys(db).length} pages dans seo/pages.json`);
}
main().catch((e) => { console.error('ERREUR', e.message); process.exit(1); });
