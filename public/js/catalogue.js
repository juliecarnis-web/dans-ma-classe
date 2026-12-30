// Les matières et leurs applis, lues dans le catalogue de chaque site (sites.js). Aucun contenu ici : chapitres et exercices viennent des applis.
import { SITES } from './sites.js';
import { catalogueOk, adresseMissions } from './valide.js';
import { NIVEAUX, niveauDe, baseDe, cleAppli, cleMissions } from './niveaux.js';
// Couleurs de chaque domaine : celles de son appli (--subject, --subject-soft, --subject-ink), et le texte lisible posé dessus.
// Une appli qui n'est pas dans cette liste prend la couleur de sa matière (teintesDe).
const TEINTES = {
  orthographe: ['#33702a', '#ebf3e7', '#23501c'], edl: ['#2855a6', '#e9eef9', '#1d3f7d'], vocabulaire: ['#d6005c', '#fde7f0', '#a10045'], comprehension: ['#c4520a', '#ffefe2', '#9a3d04'],
  'calcul-mental': ['#141414', '#f1efe8', '#141414'], numeration: ['#c62828', '#fdecea', '#8e1b1b'], 'calcul-pose': ['#c62828', '#fdecea', '#8e1b1b'], problemes: ['#e8a317', '#fdf1d6', '#7a4f00', '#2b1c00'], geometrie: ['#3f7f1f', '#eaf4e2', '#2c5c14'], grandeurs: ['#163a9c', '#e6edfb', '#0f2a73'],
  histoire: ['#1f3f75', '#e7f0fb', '#17305a'], geographie: ['#8cc152', '#eef7e5', '#2e5e16', '#17330c'], emc: ['#50565d', '#eceef0', '#33383d'],
};
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const meler = (h, vers, part) => `#${rvb(h).map((v, i) => Math.round(v + (rvb(vers)[i] - v) * part).toString(16).padStart(2, '0')).join('')}`;
const lum = (h) => rvb(h).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** Couleur, fond pâle, texte sur le fond pâle, texte sur la couleur : toujours lisibles (4,5 au moins). */
export function teintesDe(couleur) {
  const pale = meler(couleur, '#ffffff', 0.9); let encre = couleur;
  while (contraste(encre, pale) < 5) encre = meler(encre, '#000000', 0.15);
  return [couleur, pale, encre, contraste(couleur, '#ffffff') >= 4.5 ? '#ffffff' : '#000000'];
}

export const MATIERES = [], APPLIS = []; // tous les niveaux ; remplies par recevoir(), toujours les mêmes tableaux
const MODULES = new Map(); // niveau → son module Missions : ce n'est pas une appli, il n'est jamais dans MATIERES ni dans APPLIS
const infosNiveau = new Map(); // niveau → { nom, couleur }
const recus = new Map(), objets = new Map(), fantomes = new Map();
/** Un catalogue (reçu, ou gardé en mémoire) : contrôlé, puis pris en compte. Les applis « Bientôt » sont ignorées. */
export function recevoir(site, brut) {
  if (!catalogueOk(brut) || brut.site !== site.id) return false;
  recus.set(site.id, brut); infosNiveau.clear(); MODULES.clear(); MATIERES.length = APPLIS.length = 0;
  for (const s of SITES) {
    const c = recus.get(s.id); if (!c) continue;
    const infos = { id: s.id, nom: c.nom, coffreCommun: c.coffreCommun };
    for (const n of c.niveaux) if (!infosNiveau.has(n.id)) { infosNiveau.set(n.id, n);
      const u = adresseMissions(n), cle = cleMissions(n.id); if (u) { if (!objets.has(cle)) objets.set(cle, { id: cle, niveau: n.id, missions: true }); MODULES.set(n.id, Object.assign(objets.get(cle), { nom: 'Missions', logo: 'assets/logo.png', url: new URL(u, s.url).href, site: infos, couleur: '#03123a', pastel: '#eef0f6', encre: '#03123a', surcouleur: '#ffffff' })); }
      for (const m of n.matieres) { // un niveau n'appartient qu'à un site
      const applis = m.applis.filter((a) => a.url).map((a) => {
        const id = cleAppli(a.id, n.id); if (!objets.has(id)) objets.set(id, { id, niveau: n.id, etat: 'attente' });
        const o = objets.get(id), [couleur, pastel, encre, surcouleur = '#ffffff'] = Object.hasOwn(TEINTES, a.id) ? TEINTES[a.id] : teintesDe(m.couleur);
        return Object.assign(o, { nom: a.nom, logo: a.logo ? new URL(a.logo, s.url).href : 'assets/logo.png', url: new URL(a.url, s.url).href, site: infos, couleur, pastel, encre, surcouleur });
      });
      if (applis.length) { MATIERES.push({ niveau: n.id, nom: m.nom, couleur: m.couleur, applis }); APPLIS.push(...applis); }
    } }
  }
  return true;
}
/** Le module Missions d'un niveau de classe, s'il existe. */
export const moduleDe = (niveau) => MODULES.get(niveau);
export const modules = () => [...MODULES.values()];
export const matieresDe = (niveau) => MATIERES.filter((m) => m.niveau === niveau);
/** Les niveaux qui ont au moins une appli ouverte. */
export const niveauxOuverts = () => NIVEAUX.filter((n) => MATIERES.some((m) => m.niveau === n));
export const nomNiveau = (n) => infosNiveau.get(n)?.nom ?? n.toUpperCase();
export const couleurNiveau = (n) => infosNiveau.get(n)?.couleur ?? '#434b63';
/** Le catalogue en ligne d'un site ; null s'il ne répond pas ou n'a pas la forme attendue. */
export async function charger(site) {
  try {
    const r = await fetch(new URL('catalogue.json', site.url), { cache: 'no-cache', credentials: 'omit', signal: AbortSignal.timeout(12000) });
    const t = r.ok ? await r.text() : ''; if (!t || t.length > 200000) return null;
    const c = JSON.parse(t); return recevoir(site, c) ? c : null;
  } catch { return null; }
}
/** Couleurs du domaine, pour un attribut style. */
export const teinte = (a) => `--c:${a.couleur};--doux:${a.pastel};--encre:${a.encre};--sur:${a.surcouleur}`;
/** Une appli du menu absente du catalogue : elle s'affiche, sans adresse. */
function fantome(id) {
  if (!fantomes.has(id)) { const b = baseDe(id), [couleur, pastel, encre, surcouleur = '#ffffff'] = Object.hasOwn(TEINTES, b) ? TEINTES[b] : teintesDe('#434b63'); fantomes.set(id, { id, niveau: niveauDe(id), nom: (b[0].toUpperCase() + b.slice(1)).replaceAll('-', ' '), logo: 'assets/logo.png', url: null, etat: 'muet', couleur, pastel, encre, surcouleur }); }
  return fantomes.get(id);
}
export const appliDe = (id) => APPLIS.find((a) => a.id === id) ?? modules().find((m) => m.id === id) ?? fantome(id);
/** Ce que le mot de passe ouvre : tout le site s'il a un coffre commun, sinon l'appli seule. */
export const serrureDe = (a) => (a.site?.coffreCommun ? `site-${a.site.id}` : a.id.replace('@', '-'));
export const nomSerrure = (a) => (a.site?.coffreCommun ? a.site.nom : a.nom);
