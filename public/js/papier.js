// Les évaluations sur papier : A4 portrait, à plusieurs par feuille dès que possible, sans couper un exercice, SANS correction (elle n'est même pas écrite dans la page).
import { lignes, svg } from './seyes.js';
import { esc, propre } from './valide.js';
import { poser, grossir, corps, sansColonnes, ZOOM } from './fiche.js';
import { docsHtml, questionsHtml, aideHtml, imagesPretes } from './rendu.js';
const MM = 96 / 25.4;
// Les marges sont dans la page elle-même, pas dans @page : le navigateur n'a plus la place d'écrire son titre, son adresse et sa date.
// La feuille (.ppage) fait 210 mm de large : Safari, qui grossit d'office les pages plus étroites, imprime alors en taille réelle.
// Elle est plus courte que 297 mm (283 au plus) : une imprimante qui garde 5 mm de marge n'en fait pas déborder un morceau sur une feuille blanche.
const PAGE = 271, LARGE = 184; // hauteur et largeur utiles (mm) : 23 carreaux de large
const HDOC = [95, 85, 75, 65, 55, 45, 38]; // hauteur maximale des documents (mm), du plus grand au plus petit
const NIV = [[1, 1], [.95, .85], [.9, .72], [.86, .6]]; // pour tenir à plusieurs sur une feuille : réduction du texte (jamais sous 12 pt) et des grandes figures des fiches
const C = 8, VIDE = 4; // carreau du cahier (mm), espace au-dessus du Seyès (mm)
const GRAND = 165; // hauteur maximale (mm) d'un document agrandi pour remplir une page
const MINI = 6; // s'il manque un peu de place, le Seyès peut descendre jusque-là plutôt que de passer sur une autre page

const EXACT = 9; // jusqu'à 9 exercices, toutes les répartitions sont essayées
/** Meilleure répartition des exercices : le moins de feuilles, puis l'ordre du menu, puis les plus grandes tailles.
 *  H[i][niveau] : hauteur de l'exercice i avec ses lignes ; seul[i] : il garde sa feuille ; place(i) : hauteur libre d'une feuille qui commence par i. */
export function repartir(H, seul, place) {
  const n = H.length, N = H[0]?.length ?? 0; let mieux = null;
  const niveau = (g) => { for (let v = 0; v < N; v++) if (g.reduce((t, i) => t + H[i][v], 0) <= place(g[0])) return v; return -1; };
  const voir = (i, G) => {
    if (mieux && G.length > mieux.note[0]) return;
    if (i === n) {
      const o = G.flatMap((g) => g.l); let inv = 0; o.forEach((a, x) => { for (let y = x + 1; y < n; y++) if (a > o[y]) inv++; });
      const note = [G.length, inv, G.reduce((t, g) => t + g.v, 0)], k = mieux ? note.findIndex((x, j) => x !== mieux.note[j]) : 0;
      if (!mieux || (k >= 0 && note[k] < mieux.note[k])) mieux = { note, G: G.map((g) => ({ ...g })) };
      return;
    }
    if (!seul[i]) G.forEach((g, k) => { if (seul[g.l[0]]) return; const l = [...g.l, i], v = niveau(l); if (v >= 0) voir(i + 1, G.map((x, j) => (j === k ? { l, v } : x))); });
    voir(i + 1, [...G, { l: [i], v: seul[i] ? 0 : Math.max(0, niveau([i])) }]);
  };
  if (n <= EXACT) { voir(0, []); return mieux.G; }
  // Longue liste : essayer toutes les répartitions prendrait trop de temps. Dans l'ordre du menu, ou en plaçant d'abord les plus grands.
  const essai = (ordre, tous) => {
    const G = [];
    for (const i of ordre) {
      let choix = null;
      if (!seul[i]) for (const g of tous ? G : G.slice(-1)) {
        if (seul[g.l[0]]) continue; const l = [...g.l, i].sort((a, b) => a - b), v = niveau(l); if (v < 0) continue;
        const reste = place(l[0]) - l.reduce((t, j) => t + H[j][v], 0); if (!choix || reste < choix.reste) choix = { g, l, v, reste };
      }
      if (choix) Object.assign(choix.g, { l: choix.l, v: choix.v }); else G.push({ l: [i], v: seul[i] ? 0 : Math.max(0, niveau([i])) });
    }
    return G.sort((a, b) => a.l[0] - b.l[0]);
  };
  const suite = H.map((_, i) => i), grands = [0, ...suite.slice(1).sort((a, b) => H[b].at(-1) - H[a].at(-1))];
  return [essai(suite, false), essai(suite, true), essai(grands, true)].reduce((a, b) => (b.length < a.length ? b : a));
}

const arrDocs = (zone) => [...zone.querySelectorAll('.fiche')].map((h) => imagesPretes(h.shadowRoot));
/** Papier Seyès en taille réelle (carreaux de 8 mm), sur toute la largeur. */
function cahier(rangs) {
  const d = document.createElement('div'); d.className = 'pseyes'; d.style.height = `${rangs * C}mm`;
  d.innerHTML = svg(LARGE, rangs * C, lignes(LARGE, rangs * C)); return d;
}
/** Documents côte à côte à la même hauteur : chacun a une largeur proportionnelle à sa forme. À partir de 3, sur plusieurs rangées. */
function ranger(z) {
  const D = [...z.querySelectorAll('.doc')], forme = (d) => { const im = d.querySelector('img'); return im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 1; };
  D.forEach((d) => d.style.setProperty('--r', forme(d).toFixed(4)));
  const rangees = []; let r = [];
  for (const d of D) { if (r.length && (r.length >= 3 || [...r, d].reduce((t, x) => t + forme(x), 0) > (D.length > 2 ? 2.6 : 4))) { rangees.push(r); r = []; } r.push(d); }
  if (r.length) rangees.push(r);
  z.replaceChildren(...rangees.map((l) => { const e = document.createElement('div'); e.className = 'rang'; e.append(...l); return e; }));
}
/** Coupe un exercice trop long entre deux questions : renvoie la suite, à mettre sur une autre page. */
function suite(x, max) {
  const s = x.cloneNode(false), h = document.createElement('h2'); h.innerHTML = `${x.querySelector('h2').innerHTML}<span>(suite)</span>`; s.append(h); s.classList.remove('long');
  const fige = (e) => !e || e.matches('h2, .pcons, .pdocs');
  while (x.getBoundingClientRect().height > max && !fige(x.lastElementChild)) {
    const e = x.lastElementChild, li = e.matches('ol') ? e.lastElementChild : null;
    if (!li) { h.after(e); continue; }
    const la = h.nextElementSibling; // la même liste continue, ou une nouvelle
    if (la?.matches('ol') && la.dataset.de === (e.dataset.de ??= Math.random())) la.prepend(li); else { const o = e.cloneNode(false); o.append(li); h.after(o); }
    if (!e.childElementCount) { e.remove(); const t = x.lastElementChild; if (t?.matches('.bt')) h.after(t); }
  }
  return s;
}
/** L'élève écrit sur la feuille : « dans ton cahier » n'a plus de sens. « Les carreaux de ton cahier » ou « ton cahier de… » restent. */
export const sansCahier = (t) => t.replace(/(^|[.!?:»]\s+)(?:Dans|Sur) (?:ton|votre) cahier(?!\s+(?:de|du|d’|d'))\s*,?\s*(\p{L})/gu, (m, a, l) => a + l.toUpperCase())
  .replace(/\s+(?:dans|sur) (?:ton|votre) cahier(?!\s+(?:de|du|d’|d'))(?![\p{L}\p{N}])/giu, '');
function oterCahier(x) {
  for (const r of [x, ...[...x.querySelectorAll('.fiche')].map((h) => h.shadowRoot)]) {
    const w = document.createTreeWalker(r, 4); while (w.nextNode()) { const n = w.currentNode; if (/cahier/i.test(n.data) && !n.parentElement?.closest('figcaption, style, svg')) { const t = sansCahier(n.data); if (t !== n.data) n.data = t; } }
  }
}
/** evals : [{ ex, matiere, chapitre }]. rangs : lignes de Seyès sous chaque exercice (0 : aucune), ou null. niveau : écrit sur chaque feuille (rien pour une classe à un seul niveau). Renvoie les numéros des évaluations plus longues qu'une page. */
export async function preparer(zone, evals, { rangs = null, niveau = '' } = {}) {
  const lig = (k) => rangs?.[k] ?? 0;
  const titre = ({ ex, matiere, chapitre }) => `<h2><span class="pno">${esc(ex.n)}</span><span>${esc(matiere)} : ${esc(chapitre)}</span></h2>`;
  zone.innerHTML = `<div class="feuille"><header class="ptete"><img src="assets/logo.png" alt="" width="76" height="76">${niveau ? `<b class="pclasse">${esc(niveau)}</b>` : ''}<div class="pnom"><span>Prénom : <i></i></span><span>Date : <i></i></span></div></header>
    ${evals.map((e, k) => `<article class="pex" data-k="${k + 1}">${titre(e)}${e.ex.fiche ? '<div class="fiche"></div>' : `<p class="pcons">${propre(e.ex.consigne)}</p><div class="pdocs n${Math.min(3, e.ex.docs.length)}">${docsHtml(e.ex)}</div>${questionsHtml(e.ex)}${aideHtml(e.ex)}`}</article>`).join('')}</div>`;
  // Fiches dessinées par les applis : agrandies pour que le texte atteigne 14 pt (sauf figures en taille réelle).
  zone.querySelectorAll('.pex').forEach((x, k) => { const f = x.querySelector('.fiche'); if (f) { const { fiche } = evals[k].ex; x.fz = poser(f, fiche); sansColonnes(x.fz); x.zmax = evals[k].reelle ? 1 : Math.max(1, 14 * 96 / 72 / corps(x.fz)); grossir(x.fz, x.zmax); } });
  zone.querySelectorAll('.pex').forEach((x, k) => { if (lig(k)) oterCahier(x); });
  await Promise.all([imagesPretes(zone), ...arrDocs(zone), document.fonts.ready]);
  zone.querySelectorAll('.pdocs').forEach(ranger);
  const feuille = zone.querySelector('.feuille'), entete = zone.querySelector('.ptete'), arts = [...zone.querySelectorAll('.pex')];
  const tete = entete.getBoundingClientRect().height + 12, page = PAGE * MM - 6;
  const haut = (x) => x.getBoundingClientRect().height;
  const mm = (n) => (n ? (n * C + VIDE) * MM : 0); // place prise par n lignes
  // Grandes figures d'accompagnement des fiches (boulier, bande…), sauf celles en taille réelle : elles peuvent être un peu réduites.
  arts.forEach((x, k) => { x.figs = !x.fz || evals[k].reelle ? [] : [...x.fz.querySelectorAll('.xsup svg, .xsup img')].filter((f) => !f.parentElement.closest('svg')).map((f) => { const b = f.getBoundingClientRect(), z = ZOOM ? x.zmax : 1; return { f, w: b.width / z, h: b.height / z, grande: b.height > 45 * MM }; }).filter((f) => f.grande); });
  const tailler = (x, v) => {
    if (!x.fz) { x.classList.remove('serre'); x.style.setProperty('--hd', `${HDOC[v]}mm`); return; }
    x.figs.forEach(({ f, w, h }) => Object.assign(f.style, v ? { width: `${w * NIV[v][1]}px`, height: `${h * NIV[v][1]}px`, maxWidth: '100%' } : { width: '', height: '', maxWidth: '' }));
    grossir(x.fz, Math.max(1, x.zmax * NIV[v][0]));
  };
  /** Un exercice seul sur sa feuille : la plus grande taille qui tient, sinon moins de lignes, sinon les lignes sur la feuille suivante. */
  const seule = (x, k) => {
    const entiere = k ? page : page - tete, voulu = lig(k);
    const ajuster = (max) => {
      for (let v = 0; v < (x.fz ? NIV.length : HDOC.length); v++) { tailler(x, v); if (haut(x) <= max) return true; }
      if (x.fz) { grossir(x.fz, 1); return haut(x) <= max; } // jamais sous la taille prévue par l'appli
      x.classList.add('serre'); return haut(x) <= max; // texte à 14 pt
    };
    let n = voulu, bon = ajuster(entiere - mm(n));
    if (!bon && n > MINI) { bon = ajuster(entiere - mm(MINI)); if (bon) n = Math.min(voulu, Math.floor(((entiere - haut(x)) / MM - VIDE) / C)); }
    if (!bon && n) { n = 0; bon = ajuster(entiere); }
    x.rangs = bon ? n : 0;
    if (!bon) { x.classList.add('long'); x.querySelector('.fiche')?.setAttribute('data-long', ''); if (!x.fz) x.style.setProperty('--hd', '75mm'); }
    return !bon;
  };
  // Le blanc au-dessus du premier exercice (3 mm) et sous le dernier (5 mm) disparaît : autant de place en plus.
  const H = arts.map((x, k) => NIV.map((_, v) => { tailler(x, v); return haut(x) + mm(lig(k)); }));
  const place = (k) => (k ? page + 8 * MM : page - tete + 5 * MM), seul = H.map((h, k) => h.at(-1) > place(k));
  const pages = [];
  for (const { l, v } of repartir(H, seul, place)) {
    const L = l.map((k) => arts[k]);
    if (!seul[l[0]]) { l.forEach((k) => { tailler(arts[k], v); arts[k].rangs = lig(k); }); pages.push({ arts: L }); continue; }
    pages.push({ arts: L, long: seule(L[0], l[0]) });
    if (lig(l[0]) && !L[0].rangs) pages.push({ arts: [], cahier: l[0] + 1 });
  }
  // Les documents grandissent pour profiter de la place libre (sans devenir flous).
  pages.forEach((p, k) => {
    const L = p.arts.filter((x) => x.querySelector('.pdocs img')); if (p.long || !L.length) return;
    const place = (k ? page : page - tete) - p.arts.reduce((t, x) => t + mm(x.rangs), 0), avant = L.map((x) => parseFloat(x.style.getPropertyValue('--hd')) || HDOC[0]);
    const net = Math.min(GRAND, ...L.flatMap((x) => [...x.querySelectorAll('.pdocs img')].map((im) => im.naturalHeight / 140 * 25.4)));
    for (let h = GRAND; h > Math.max(...avant); h -= 5) {
      if (h > net) continue;
      L.forEach((x) => x.style.setProperty('--hd', `${h}mm`));
      if (p.arts.reduce((t, x) => t + haut(x), 0) <= place) return;
    }
    L.forEach((x, j) => x.style.setProperty('--hd', `${avant[j]}mm`));
  });
  const longs = arts.filter((x) => x.classList.contains('long')).map((x) => Number(x.dataset.k));
  // Exercices plus longs qu'une page : la suite va sur sa propre feuille, avec ses marges.
  for (let k = 0; k < pages.length; k++) {
    const p = pages[k], x = p.arts[0]; if (!p.long || x.fz) continue;
    const s = suite(x, k ? page : page - tete); p.long = false; x.classList.remove('long');
    if (s.childElementCount > 1) { feuille.append(s); pages.splice(k + 1, 0, { arts: [s], long: haut(s) > page }); }
  }
  // Les vraies pages, avec le Seyès.
  feuille.classList.add('pages');
  feuille.replaceChildren(...pages.map((p, k) => {
    const s = document.createElement('section'); s.className = `ppage${p.long ? ' longue' : ''}`;
    if (!k) s.append(entete); else if (niveau) s.dataset.niv = niveau;
    if (p.cahier) { const t = document.createElement('h2'); t.innerHTML = `<span class="pno">${esc(evals[p.cahier - 1].ex.n)}</span><span>${esc(evals[p.cahier - 1].matiere)} : ma réponse</span>`; s.append(t, cahier(Math.min(lig(p.cahier - 1), Math.floor((PAGE - 14) / C)))); return s; }
    p.arts.forEach((x) => { s.append(x); if (x.rangs) x.append(cahier(x.rangs)); });
    return s;
  }));
  return longs;
}
/** Feuilles de mission : une page A4 chacune, avec le niveau de classe et la place du nom de l'équipe. L : [{ fiche, classe }]. */
export async function preparerMissions(zone, L) {
  zone.innerHTML = `<div class="feuille pages">${L.map(({ classe }) => `<section class="ppage"><header class="ptete"><img src="assets/logo.png" alt="" width="76" height="76"><b class="pclasse">${esc(classe)}</b><div class="pnom"><span>Équipe : <i></i></span><span>Date : <i></i></span></div></header><div class="fiche"></div></section>`).join('')}</div>`;
  const Z = [...zone.querySelectorAll('.fiche')].map((h, k) => poser(h, L[k].fiche));
  await Promise.all([imagesPretes(zone), ...arrDocs(zone), document.fonts.ready]);
  // Un peu plus grand s'il y a la place ; réduit s'il le faut, pour tenir sur une seule page.
  Z.forEach((z) => { const p = z.getRootNode().host.closest('.ppage'); for (const k of [1.25, 1.15, 1.05, 1, .92, .84, .76, .68, .6]) { grossir(z, k); if (p.getBoundingClientRect().height <= (PAGE + 12) * MM && z.scrollWidth <= z.clientWidth + 1) break; } });
}
/** Ouvre la fenêtre d'impression. Renvoie false si le navigateur l'a refusée (aperçu de claude.ai). */
export function imprimer() {
  return new Promise((ok) => {
    let vu = false; const on = () => { vu = true; };
    window.addEventListener('beforeprint', on, { once: true });
    try { window.print(); } catch { /* refusé */ }
    setTimeout(() => { window.removeEventListener('beforeprint', on); ok(vu); }, 700);
  });
}
