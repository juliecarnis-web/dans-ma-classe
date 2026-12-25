// Le menu du jour : uniquement des identifiants (appli, chapitre, exercice, mode). Jamais de contenu ni de mot de passe.
//   e : évaluations (1 à 7) · m : modelage (0 ou 1) · l : leçon (0 ou 1) · x : entraînements (1 à 10)
//   t (entraînements) : 'c' = En classe, 'p' = Espace enseignant
export const MAX = { e: 7, m: 1, l: 1, x: 10 };
export const vide = () => ({ e: [], m: [], l: [], x: [] });
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const avecEx = (s, i) => s === 'e' || s === 'm' || (s === 'x' && i.t === 'p');

/** Remet un menu en forme : tout ce qui n'a pas la forme attendue est ignoré. */
export function nettoyer(brut, connues) {
  const out = vide();
  for (const s of Object.keys(MAX)) for (const i of Array.isArray(brut?.[s]) ? brut[s] : []) {
    if (out[s].length >= MAX[s] || !i || !connues.includes(i.a) || !ID.test(i.c ?? '')) continue;
    if (s === 'x' && !['c', 'p'].includes(i.t)) continue;
    if (avecEx(s, i) && !ID.test(i.n ?? '')) continue;
    out[s].push({ a: i.a, c: i.c, ...(avecEx(s, i) ? { n: i.n } : {}), ...(s === 'x' ? { t: i.t } : {}) });
  }
  return out;
}
/** Menu → « e:histoire.01.13,edl.2.21;m:… » (partie du lien après #m=). */
export const coder = (menu) => Object.keys(MAX).filter((s) => menu[s].length)
  .map((s) => `${s}:${menu[s].map((i) => [i.a, i.c, ...(s === 'x' ? [i.t] : []), ...(avecEx(s, i) ? [i.n] : [])].join('.')).join(',')}`).join(';');
export function decoder(txt, connues) {
  const brut = vide();
  for (const part of String(txt).slice(0, 4000).split(';')) {
    const [s, liste] = part.split(':');
    if (!Object.hasOwn(MAX, s) || !liste) continue;
    brut[s] = liste.split(',').map((x) => { const p = x.split('.'); return s === 'x' ? { a: p[0], c: p[1], t: p[2], n: p[3] } : { a: p[0], c: p[1], n: p[2] }; });
  }
  return nettoyer(brut, connues);
}
export const estVide = (menu) => !Object.values(menu).some((l) => l.length);
/** Applis du menu dont l'espace enseignant est nécessaire (dans l'ordre du menu). sections : « exl »… pour n'en regarder que certaines. */
export const protegees = (menu, sections = 'emx') => [...new Set([...sections].flatMap((s) => menu[s].filter((i) => avecEx(s, i)).map((i) => i.a)))];
/** Un écran par élément : le cahier (toutes les évaluations), le modelage, la leçon, puis chaque entraînement. */
export const ecrans = (menu) => [
  ...(menu.e.length ? [{ type: 'cahier' }] : []),
  ...menu.m.map((i) => ({ type: 'modelage', i })),
  ...menu.l.map((i) => ({ type: 'apprendre', i })),
  ...menu.x.map((i) => ({ type: i.t === 'c' ? 'classe' : 'prof', i })),
];
