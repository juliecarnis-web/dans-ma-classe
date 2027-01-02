// Le menu du jour : des identifiants (appli, chapitre, exercice, mode), et les tâches que l'enseignante écrit elle-même. Jamais de contenu d'appli ni de mot de passe.
//   e : évaluations (sans limite) · p : test de positionnement (QCM et exercices, sans limite ; mêmes éléments que x) · m : modelage (0 ou 1) · l : leçons (sans limite) · x : entraînements (sans limite)
//   a : l'appli et son niveau, « numeration@cm1 » (sans niveau : CM2) · g : 1 si l'élément est pour toute la classe, quel que soit le niveau de l'appli
//   t (facultatif) : missions [{ v: 'cm2', i: 'edl-04', n: [1, 2, 3], s: 1 }] : niveau de classe, mission, niveaux de la mission (1 à 3), séance · g : 1 si elle est pour toute la classe
//       c : chapitre au choix · d : version du document (0 ou 1) · k : ['edl', '04'], le chapitre de la mission, pour l'afficher avant le mot de passe. Jamais de titre ni de phrase.
//   k : { l: 1, m: 0… } moments vécus ensemble (1) ou chacun à son rythme (0) ; absent : ensemble dans un même cycle
//   n : [{ v: 'cm2', x: 'Dictée bilan' }] tâches écrites au clavier pour le cahier du jour, avec leur niveau · f (facultatif) : couleur (r, v, n ; sans lettre : bleu), s = souligné, l = une ligne sautée avant
//   t (entraînements) : 'c' = En classe, 'p' = Espace enseignant · r : réglages de « En classe » (activité, niveaux, durée…), en base64
import { reglagesOk } from './valide.js';
import { NIVEAUX, niveauDe, baseDe, normale, memeCycle, cleMissions } from './niveaux.js';
export const MAX_TACHES = 12; // par niveau
/** Texte d'une tâche : une ligne, 120 lettres au plus. */
export const texteTache = (t) => (typeof t === 'string' ? t.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 120).trim() : '');
const FORME = /^[rvn]?s?l?$/, TEINTES = { r: 'rouge', v: 'vert', n: 'noir' };
/** Présentation d'une tâche : « rsl » ↔ { couleur, souligne, saute }. */
export const lireForme = (f = '') => ({ couleur: TEINTES[f[0]] ?? 'bleu', souligne: f.includes('s'), saute: f.includes('l') });
export const tache = (v, x, o) => { const f = `${Object.keys(TEINTES).find((k) => TEINTES[k] === o.couleur) ?? ''}${o.souligne ? 's' : ''}${o.saute ? 'l' : ''}`; return { v, x, ...(f ? { f } : {}) }; };
const enBase = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const deBase = (t) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))); } catch { return ''; } };
export const MAX_MISSIONS = 8; // par niveau de classe et par demi-journée
/** Au plus, pour chaque niveau. */
export const MAX = { e: Infinity, p: Infinity, m: 1, l: Infinity, x: Infinity };
export const PAR_CAHIER = 7; // évaluations par écran de cahier : au-delà, l'écriture serait trop petite pour être lue de loin
const REGLAGES = /^[A-Za-z0-9_-]{4,8000}$/;
/** Réglages ↔ texte court pour le menu et le lien. */
export const ecrireReglages = (o) => { let b = ''; for (const x of new TextEncoder().encode(JSON.stringify(o))) b += String.fromCharCode(x); return btoa(b).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
export function lireReglages(t) {
  try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)))); return reglagesOk({ prefs: o.p ?? {}, adresse: o.a ?? '' }) ? { prefs: o.p ?? {}, adresse: o.a ?? '', resume: String(o.s ?? '').slice(0, 160) } : null; } catch { return null; }
}
/** À qui s'adresse un élément : un niveau, ou toute la classe. */
export const lieuMission = (i) => (i.g ? 'tous' : i.v);
export const lieuDe = (i) => (i.g ? 'tous' : niveauDe(i.a));
/** Ce moment est-il vécu ensemble ? Le choix de l'enseignante, sinon : oui dans un même cycle. */
export const ensemble = (menu, s, classe) => (menu.k?.[s] ?? (memeCycle(classe) ? 1 : 0)) === 1;
export const vide = () => ({ e: [], p: [], m: [], l: [], x: [] });
const ID = /^[A-Za-z0-9_-]{1,40}$/;
/** Parties dont les éléments ont un mode : « En classe » (c) ou exercice du manuel (p). */
const aMode = (s) => s === 'x' || s === 'p';
const avecEx = (s, i) => s === 'e' || s === 'm' || (aMode(s) && i.t === 'p');
/** Réglages « QCM sur ce chapitre » : chaque appli ne prend que ceux qu'elle connaît (pont-prof.js). */
export const reglagesQcm = (c, nb = 8) => { const qcm = { ids: [String(c)], count: nb }; return ecrireReglages({ p: { classCfg: { ...qcm, mode: 'qcm' }, classeAct: 'qcm', classeMode: 'qcm', classeQcm: { ...qcm, sorte: 'tout' } }, s: `QCM · ${nb} questions` }); };

/** Décembre 2026 : dans Compréhension, les chapitres 01 à 08 sont devenus 0 à 7 (ceux du manuel). Les deux séries ne se recouvrent pas.
 *  Les menus enregistrés et les liens d'avant sont convertis à la lecture ; les autres applis ne sont pas concernées. */
export const codeActuel = (a, c) => (a === 'comprehension' && /^0[1-8]$/.test(c ?? '') ? String(Number(c) - 1) : c);
/** Les réglages de « En classe » contiennent aussi les notions cochées. */
function reglagesActuels(a, t) {
  const o = lireReglages(t), ids = o?.prefs.classCfg?.ids;
  if (!Array.isArray(ids) || ids.every((c) => codeActuel(a, c) === c)) return t;
  return ecrireReglages({ p: { ...o.prefs, classCfg: { ...o.prefs.classCfg, ids: ids.map((c) => codeActuel(a, c)) } }, ...(o.adresse ? { a: o.adresse } : {}), s: o.resume });
}

const MISSION = /^[a-z][a-z0-9-]{0,39}$/, CHAPITRE = /^[A-Za-z0-9_-]{1,12}$/;
/** Les missions du menu, remises en forme ; une même mission n'y est qu'une fois par niveau de classe. */
function nettoyerMissions(l) {
  const out = [];
  for (const x of Array.isArray(l) ? l : []) {
    const n = [1, 2, 3].filter((k) => Array.isArray(x?.n) && x.n.includes(k));
    if (!x || !NIVEAUX.includes(x.v) || typeof x.i !== 'string' || !MISSION.test(x.i) || !n.length) continue;
    const m = { v: x.v, i: x.i, n, s: [1, 2, 3].includes(x.s) ? x.s : 1, ...(x.g === 1 ? { g: 1 } : {}), ...(typeof x.c === 'string' && CHAPITRE.test(x.c) ? { c: x.c } : {}), ...([0, 1].includes(x.d) ? { d: x.d } : {}), ...(Array.isArray(x.k) && x.k.length === 2 && x.k.every((y) => typeof y === 'string') && MISSION.test(x.k[0]) && CHAPITRE.test(x.k[1]) ? { k: x.k } : {}) };
    const freres = out.filter((y) => lieuMission(y) === lieuMission(m)); if (freres.length < MAX_MISSIONS && !freres.some((y) => y.i === m.i && y.v === m.v)) out.push(m);
  }
  return out;
}
const memeMission = (a, b) => a.i === b.i && a.v === b.v && lieuMission(a) === lieuMission(b);
// ───── Missions en cours : [{ …mission du menu, nb : nombre de séances, debut, vu : « 2026-12-29 » }], la dernière projetée d'abord. Gardées sur cet ordinateur, des identifiants et des dates seulement.
export const MAX_COURS = 3; // par niveau de classe
const JOUR = /^\d{4}-\d{2}-\d{2}$/, laDate = (x) => typeof x === 'string' && JOUR.test(x) && !Number.isNaN(Date.parse(x));
export function nettoyerCours(l) {
  const out = [];
  for (const x of Array.isArray(l) ? l : []) {
    const [m] = nettoyerMissions([x]); if (!m || !laDate(x.debut) || !laDate(x.vu)) continue;
    if (!out.some((y) => memeMission(y, m)) && out.filter((y) => y.v === m.v).length < MAX_COURS) out.push({ ...m, nb: [1, 2, 3].includes(x.nb) ? Math.max(x.nb, m.s) : 3, debut: x.debut, vu: x.vu });
  }
  return out;
}
/** Une mission vient d'être projetée (ou de changer de séance au tableau) : elle passe en tête, son début est gardé. */
export const noterCours = (l, m, nb, jour) => nettoyerCours([{ ...m, nb, debut: l.find((y) => memeMission(y, m))?.debut ?? jour, vu: jour }, ...l.filter((y) => !memeMission(y, m))]);
/** La séance à reprendre : la même le même jour, la suivante un autre jour. finie : toutes ont été faites. */
export const suiteCours = (x, jour) => ({ seance: x.vu === jour ? x.s : Math.min(x.s + 1, x.nb), finie: x.vu !== jour && x.s >= x.nb });
/** Remet une mission dans une demi-journée, à la place de la même si elle y est déjà. false : la partie est pleine. */
export function reprendre(menu, { nb, debut, vu, ...m }, s) {
  const T = menu.t ?? [], k = T.findIndex((y) => memeMission(y, m)), i = { ...m, s };
  if (k >= 0) T[k] = i; else if (T.filter((y) => lieuMission(y) === lieuMission(m)).length >= MAX_MISSIONS) return false; else menu.t = [...T, i];
  return true;
}
export const auMenu = (menu, m, s) => (menu.t ?? []).some((y) => memeMission(y, m) && y.s === s && String(y.n) === String(m.n));
/** Dans le lien : « cm2.edl-04.1-2-3.1 », puis si besoin le chapitre au choix, le document et le chapitre de la mission. */
const coderMission = (m) => [m.g ? `${m.v}-tous` : m.v, m.i, m.n.join('-'), m.s, m.c ?? '', m.d ?? '', m.k ? m.k.join('~') : ''].join('.').replace(/\.+$/, '');
const decoderMission = (t) => { const [v, i, n, s, c, d, k] = t.split('.'); return { v: v.replace(/-tous$/, ''), i, n: (n ?? '').split('-').map(Number), s: Number(s), ...(v.endsWith('-tous') ? { g: 1 } : {}), c, d: d ? Number(d) : undefined, k: k?.split('~') }; };

/** Remet un menu en forme : tout ce qui n'a pas la forme attendue est ignoré. connues : liste d'applis, ou fonction qui dit si un identifiant convient. */
export function nettoyer(brut, connues) {
  const out = vide(), convertis = new Set();
  for (const s of Object.keys(MAX)) for (const i of Array.isArray(brut?.[s]) ? brut[s] : []) {
    const a = normale(i?.a), g = i?.g === 1;
    if (!i || !(typeof connues === 'function' ? connues(a) : connues.includes(a)) || !ID.test(i.c ?? '')) continue;
    if (out[s].filter((x) => lieuDe(x) === lieuDe({ a, g })).length >= MAX[s]) continue;
    if (aMode(s) && !['c', 'p'].includes(i.t)) continue;
    if (avecEx(s, i) && !ID.test(i.n ?? '')) continue;
    const e = { a, ...(g ? { g: 1 } : {}), c: codeActuel(a, i.c), ...(avecEx(s, i) ? { n: i.n } : {}), ...(aMode(s) ? { t: i.t } : {}), ...(aMode(s) && i.t === 'c' && REGLAGES.test(i.r ?? '') && lireReglages(i.r) ? { r: reglagesActuels(a, i.r) } : {}) };
    // Choisi avant ET après le changement : une seule fois suffit.
    const jumeau = out[s].find((x) => JSON.stringify(x) === JSON.stringify(e));
    if (jumeau && (e.c !== i.c || convertis.has(jumeau))) continue;
    if (jumeau && s === 'l') continue; // une leçon ne sert qu'une fois au même endroit
    if (e.c !== i.c) convertis.add(e);
    out[s].push(e);
  }
  const k = Object.fromEntries(Object.keys(MAX).filter((s) => [0, 1].includes(brut?.k?.[s])).map((s) => [s, brut.k[s]]));
  if (Object.keys(k).length) out.k = k;
  const n = [];
  for (const t of Array.isArray(brut?.n) ? brut.n : []) { const x = texteTache(t?.x); if (x && NIVEAUX.includes(t.v) && n.filter((y) => y.v === t.v).length < MAX_TACHES) n.push({ v: t.v, x, ...(typeof t.f === 'string' && t.f && FORME.test(t.f) ? { f: t.f } : {}) }); }
  if (n.length) out.n = n;
  const m = nettoyerMissions(brut?.t); if (m.length) out.t = m;
  return out;
}
const nomLien = (i) => (i.g ? `${baseDe(i.a)}@${niveauDe(i.a)}-tous` : i.a);
/** Menu → « e:histoire.01.13,edl@cm1.2.21;m:…;k:l0 » (partie du lien après #m=). */
export const coder = (menu) => [...Object.keys(MAX).filter((s) => menu[s].length)
  .map((s) => `${s}:${menu[s].map((i) => [nomLien(i), i.c, ...(aMode(s) ? [i.t] : []), ...(avecEx(s, i) ? [i.n] : i.r ? [i.r] : [])].join('.')).join(',')}`), ...(menu.k ? [`k:${Object.entries(menu.k).map(([s, v]) => s + v).join(',')}`] : []), ...(menu.n?.length ? [`n:${menu.n.map((t) => `${t.v}.${enBase(t.x)}${t.f ? `.${t.f}` : ''}`).join(',')}`] : []), ...(menu.t?.length ? [`t:${menu.t.map(coderMission).join(',')}`] : [])].join(';');
export function decoder(txt, connues) {
  const brut = vide();
  for (const part of String(txt).split(';')) {
    const [s, liste] = part.split(':');
    if (s === 'k' && liste) brut.k = Object.fromEntries(liste.split(',').filter((x) => /^[epmlx][01]$/.test(x)).map((x) => [x[0], Number(x[1])]));
    if (s === 'n' && liste) brut.n = liste.split(',').map((x) => { const [v, t, f] = x.split('.'); return { v, x: deBase(t ?? ''), f }; });
    if (s === 't' && liste) brut.t = liste.split(',').map(decoderMission);
    if (!Object.hasOwn(MAX, s) || !liste) continue;
    brut[s] = liste.split(',').map((x) => { const p = x.split('.'), g = /@[a-z0-9]+-tous$/.test(p[0]), a = g ? p[0].slice(0, -5) : p[0]; return { a, ...(g ? { g: 1 } : {}), c: p[1], ...(aMode(s) ? { t: p[2], n: p[3], r: p[3] } : { n: p[2] }) }; });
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
export const estVide = (menu) => !menu.n?.length && !menu.t?.length && !Object.keys(MAX).some((s) => menu[s].length);
/** Pour projeter : une piste par niveau de la classe, et une pour ce qui est commun à toute la classe. Un seul niveau : tout le menu, comme il est. */
export function pistes(menu, classe) {
  const seule = [{ id: '', menu }]; if (classe.length < 2) return seule;
  const P = ['tous', ...classe].map((id) => ({ id, menu: { ...Object.fromEntries(Object.keys(MAX).map((s) => [s, menu[s].filter((i) => lieuDe(i) === id)])), n: (menu.n ?? []).filter((t) => t.v === id), t: (menu.t ?? []).filter((i) => lieuMission(i) === id) } })).filter((p) => !estVide(p.menu));
  return P.length ? P : seule;
}
/** Les niveaux présents dans la journée. */
export const niveauxDe = (jour) => new Set(Object.values(jour).flatMap((m) => Object.keys(MAX).flatMap((s) => m[s].map((i) => niveauDe(i.a))).concat((m.t ?? []).map((i) => i.v))));
/** Applis du menu dont l'espace enseignant est nécessaire (dans l'ordre du menu). sections : « exl »… pour n'en regarder que certaines. */
export const protegees = (menu, sections = 'epmxt') => [...new Set([...sections].flatMap((s) => (s === 't' ? (menu.t ?? []).map((i) => cleMissions(i.v)) : (menu[s] ?? []).filter((i) => avecEx(s, i)).map((i) => i.a))))];
/** Un écran par élément : le cahier (les évaluations, 7 par écran, et les tâches écrites sur le dernier), le test de positionnement, le modelage, chaque leçon, chaque entraînement, puis chaque mission. */
export const ecrans = (menu) => [
  ...Array.from({ length: Math.ceil(menu.e.length / PAR_CAHIER) || (menu.n?.length ? 1 : 0) }, (_, k, n = Math.ceil(menu.e.length / PAR_CAHIER) || 1) => ({ type: 'cahier', evals: menu.e.slice(k * PAR_CAHIER, (k + 1) * PAR_CAHIER), no: k + 1, sur: n })),
  ...(menu.p ?? []).map((i) => ({ type: i.t === 'c' ? 'classe' : 'prof', test: true, i })),
  ...menu.m.map((i) => ({ type: 'modelage', i })),
  ...menu.l.map((i) => ({ type: 'apprendre', i })),
  ...menu.x.map((i) => ({ type: i.t === 'c' ? 'classe' : 'prof', i })),
  ...(menu.t ?? []).map((i) => ({ type: 'mission', i })),
];
