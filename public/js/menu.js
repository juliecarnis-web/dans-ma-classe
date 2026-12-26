// Le menu du jour : uniquement des identifiants (appli, chapitre, exercice, mode). Jamais de contenu ni de mot de passe.
//   e : évaluations (sans limite) · m : modelage (0 ou 1) · l : leçon (0 ou 1) · x : entraînements (sans limite)
//   t (entraînements) : 'c' = En classe, 'p' = Espace enseignant · r : réglages de « En classe » (activité, niveaux, durée…), en base64
import { reglagesOk } from './valide.js';
export const MAX = { e: Infinity, m: 1, l: 1, x: Infinity };
export const PAR_CAHIER = 7; // évaluations par écran de cahier : au-delà, l'écriture serait trop petite pour être lue de loin
const REGLAGES = /^[A-Za-z0-9_-]{4,8000}$/;
/** Réglages ↔ texte court pour le menu et le lien. */
export const ecrireReglages = (o) => { let b = ''; for (const x of new TextEncoder().encode(JSON.stringify(o))) b += String.fromCharCode(x); return btoa(b).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
export function lireReglages(t) {
  try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)))); return reglagesOk({ prefs: o.p ?? {}, adresse: o.a ?? '' }) ? { prefs: o.p ?? {}, adresse: o.a ?? '', resume: String(o.s ?? '').slice(0, 160) } : null; } catch { return null; }
}
export const vide = () => ({ e: [], m: [], l: [], x: [] });
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const avecEx = (s, i) => s === 'e' || s === 'm' || (s === 'x' && i.t === 'p');

/** Décembre 2026 : dans Compréhension, les chapitres 01 à 08 sont devenus 0 à 7 (ceux du manuel). Les deux séries ne se recouvrent pas.
 *  Les menus enregistrés et les liens d'avant sont convertis à la lecture ; les autres applis ne sont pas concernées. */
export const codeActuel = (a, c) => (a === 'comprehension' && /^0[1-8]$/.test(c ?? '') ? String(Number(c) - 1) : c);
/** Les réglages de « En classe » contiennent aussi les notions cochées. */
function reglagesActuels(a, t) {
  const o = lireReglages(t), ids = o?.prefs.classCfg?.ids;
  if (!Array.isArray(ids) || ids.every((c) => codeActuel(a, c) === c)) return t;
  return ecrireReglages({ p: { ...o.prefs, classCfg: { ...o.prefs.classCfg, ids: ids.map((c) => codeActuel(a, c)) } }, ...(o.adresse ? { a: o.adresse } : {}), s: o.resume });
}

/** Remet un menu en forme : tout ce qui n'a pas la forme attendue est ignoré. */
export function nettoyer(brut, connues) {
  const out = vide(), convertis = new Set();
  for (const s of Object.keys(MAX)) for (const i of Array.isArray(brut?.[s]) ? brut[s] : []) {
    if (out[s].length >= MAX[s] || !i || !connues.includes(i.a) || !ID.test(i.c ?? '')) continue;
    if (s === 'x' && !['c', 'p'].includes(i.t)) continue;
    if (avecEx(s, i) && !ID.test(i.n ?? '')) continue;
    const e = { a: i.a, c: codeActuel(i.a, i.c), ...(avecEx(s, i) ? { n: i.n } : {}), ...(s === 'x' ? { t: i.t } : {}), ...(s === 'x' && i.t === 'c' && REGLAGES.test(i.r ?? '') && lireReglages(i.r) ? { r: reglagesActuels(i.a, i.r) } : {}) };
    // Choisi avant ET après le changement : une seule fois suffit.
    const jumeau = out[s].find((x) => JSON.stringify(x) === JSON.stringify(e));
    if (jumeau && (e.c !== i.c || convertis.has(jumeau))) continue;
    if (e.c !== i.c) convertis.add(e);
    out[s].push(e);
  }
  return out;
}
/** Menu → « e:histoire.01.13,edl.2.21;m:… » (partie du lien après #m=). */
export const coder = (menu) => Object.keys(MAX).filter((s) => menu[s].length)
  .map((s) => `${s}:${menu[s].map((i) => [i.a, i.c, ...(s === 'x' ? [i.t] : []), ...(avecEx(s, i) ? [i.n] : i.r ? [i.r] : [])].join('.')).join(',')}`).join(';');
export function decoder(txt, connues) {
  const brut = vide();
  for (const part of String(txt).split(';')) {
    const [s, liste] = part.split(':');
    if (!Object.hasOwn(MAX, s) || !liste) continue;
    brut[s] = liste.split(',').map((x) => { const p = x.split('.'); return s === 'x' ? { a: p[0], c: p[1], t: p[2], n: p[3], r: p[3] } : { a: p[0], c: p[1], n: p[2] }; });
  }
  return nettoyer(brut, connues);
}
/** La journée : un menu le matin, un l'après-midi, avec exactement les mêmes possibilités. */
export const MOMENTS = { matin: 'm', aprem: 'a' }; // lettre dans le lien : #m=… (matin), #a=… (après-midi), ou les deux : #m=…&a=…
export const jourVide = () => ({ matin: vide(), aprem: vide() });
/** Un ancien enregistrement (un seul menu) devient celui du matin. */
export const nettoyerJour = (b, connues) => (b?.matin || b?.aprem ? { matin: nettoyer(b.matin, connues), aprem: nettoyer(b.aprem, connues) } : { matin: nettoyer(b, connues), aprem: vide() });
/** Seulement les demi-journées remplies. */
export const coderJour = (jour) => Object.entries(MOMENTS).filter(([d]) => !estVide(jour[d])).map(([d, l]) => `${l}=${coder(jour[d])}`).join('&');
export function decoderJour(txt, connues) {
  const jour = jourVide();
  for (const part of String(txt).split('&')) for (const [d, l] of Object.entries(MOMENTS)) if (part.startsWith(`${l}=`)) jour[d] = decoder(part.slice(2), connues);
  return jour;
}
export const estVide = (menu) => !Object.values(menu).some((l) => l.length);
/** Applis du menu dont l'espace enseignant est nécessaire (dans l'ordre du menu). sections : « exl »… pour n'en regarder que certaines. */
export const protegees = (menu, sections = 'emx') => [...new Set([...sections].flatMap((s) => menu[s].filter((i) => avecEx(s, i)).map((i) => i.a)))];
/** Un écran par élément : le cahier (les évaluations, 7 par écran), le modelage, la leçon, puis chaque entraînement. */
export const ecrans = (menu) => [
  ...Array.from({ length: Math.ceil(menu.e.length / PAR_CAHIER) }, (_, k, n = Math.ceil(menu.e.length / PAR_CAHIER)) => ({ type: 'cahier', evals: menu.e.slice(k * PAR_CAHIER, (k + 1) * PAR_CAHIER), no: k + 1, sur: n })),
  ...menu.m.map((i) => ({ type: 'modelage', i })),
  ...menu.l.map((i) => ({ type: 'apprendre', i })),
  ...menu.x.map((i) => ({ type: i.t === 'c' ? 'classe' : 'prof', i })),
];
