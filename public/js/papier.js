// Les évaluations sur papier : A4 portrait, à la suite, sans couper un exercice, SANS correction (elle n'est même pas écrite dans la page).
import { lignes, svg } from './seyes.js';
import { esc, propre } from './valide.js';
import { poser, grossir, corps } from './fiche.js';
import { docsHtml, questionsHtml, aideHtml, imagesPretes } from './rendu.js';
const MM = 96 / 25.4;
// Les marges sont dans la page elle-même, pas dans @page : le navigateur n'a plus la place d'écrire son titre, son adresse et sa date.
const PAGE = 297 - 10 - 12; // hauteur utile (mm)
const HDOC = [95, 85, 75, 65, 55, 45, 38]; // hauteur maximale des documents (mm), du plus grand au plus petit
const CONFORT = 4; // les 4 premières tailles : on choisit la plus grande de celles qui donnent le moins de pages
const C = 8, VIDE = 4; // carreau du cahier (mm), espace au-dessus du Seyès (mm)
const MINI = 6; // rangs de Seyès au minimum après un exercice

const arrDocs = (zone) => [...zone.querySelectorAll('.fiche')].map((h) => imagesPretes(h.shadowRoot));
/** Papier Seyès en taille réelle (carreaux de 8 mm), sur toute la largeur. */
function cahier(rangs) {
  const d = document.createElement('div'); d.className = 'pseyes'; d.style.height = `${rangs * C}mm`;
  d.innerHTML = svg(190, rangs * C, lignes(190, rangs * C)); return d;
}
/** evals : [{ ex, matiere, chapitre }]. seyes : un espace pour écrire après chaque exercice. Renvoie les numéros des évaluations plus longues qu'une page. */
export async function preparer(zone, evals, { seyes = false } = {}) {
  const titre = ({ ex, matiere, chapitre }, k) => `<h2><span class="pno">${esc(ex.n)}</span> ${esc(matiere)} – Évaluation ${k + 1} : ${esc(chapitre)}</h2>`;
  zone.innerHTML = `<div class="feuille"><header class="ptete"><img src="assets/logo.png" alt="" width="76" height="76"><div class="pnom"><span>Prénom : <i></i></span><span>Date : <i></i></span></div></header>
    ${evals.map((e, k) => `<article class="pex" data-k="${k + 1}">${titre(e, k)}${e.ex.fiche ? '<div class="fiche"></div>' : `<p class="pcons">${propre(e.ex.consigne)}</p><div class="pdocs n${Math.min(3, e.ex.docs.length)}">${docsHtml(e.ex)}</div>${questionsHtml(e.ex)}${aideHtml(e.ex)}`}</article>`).join('')}</div>`;
  // Fiches dessinées par les applis : agrandies pour que le texte atteigne 14 pt (sauf figures en taille réelle).
  zone.querySelectorAll('.pex').forEach((x, k) => { const f = x.querySelector('.fiche'); if (f) { const { fiche } = evals[k].ex; x.fz = poser(f, fiche); x.zmax = evals[k].reelle ? 1 : Math.max(1, 14 * 96 / 72 / corps(x.fz)); grossir(x.fz, x.zmax); } });
  await Promise.all([imagesPretes(zone), ...arrDocs(zone), document.fonts.ready]);
  const feuille = zone.querySelector('.feuille'), entete = zone.querySelector('.ptete'), arts = [...zone.querySelectorAll('.pex')];
  const tete = entete.getBoundingClientRect().height + 12, page = PAGE * MM - 6;
  const haut = (x) => x.getBoundingClientRect().height;
  const place = seyes ? (MINI * C + VIDE) * MM : 0; // à garder sous chaque exercice
  /** Règle les tailles et répartit les exercices : [{ arts, reste, long?, cahier? }]. */
  const essai = (de) => {
    const pages = [{ arts: [], reste: page - tete }];
    const ajuster = (x, max) => {
      x.classList.remove('serre');
      if (x.fz) { // jamais sous la taille prévue par l'appli
        let z = x.zmax; grossir(x.fz, z); while (haut(x) > max && z > 1) { z = Math.max(1, z - 0.04); grossir(x.fz, z); }
        return haut(x) <= max;
      }
      if (HDOC.slice(de).some((h) => { x.style.setProperty('--hd', `${h}mm`); return haut(x) <= max; })) return true;
      x.classList.add('serre'); return haut(x) <= max; // texte à 14 pt
    };
    arts.forEach((x, k) => {
      x.classList.remove('long'); x.querySelector('.fiche')?.removeAttribute('data-long');
      const entiere = k ? page : page - tete;
      let sous = place, bon = ajuster(x, entiere - place);
      if (!bon && place) { sous = 0; bon = ajuster(x, entiere); } // le Seyès passe sur la page suivante
      if (!bon) { x.classList.add('long'); x.querySelector('.fiche')?.setAttribute('data-long', ''); if (!x.fz) x.style.setProperty('--hd', '75mm'); }
      const h = haut(x), p = pages.at(-1);
      if (!bon) { if (p.arts.length || !k) { if (!k) p.long = true; else pages.push({ arts: [], reste: 0, long: true }); } else p.long = true; pages.at(-1).arts.push(x); pages.at(-1).reste = 0; }
      else if (h + sous <= p.reste && !p.long && !p.cahier) { p.arts.push(x); p.reste -= h + sous; } else pages.push({ arts: [x], reste: page - h - sous });
      if (seyes && !sous) { pages.push({ arts: [], cahier: k + 1, reste: 0 }); }
    });
    return pages;
  };
  // Une page longue compte pour les feuilles qu'elle remplit.
  const nombre = (P) => P.reduce((n, p) => n + (p.long ? Math.ceil(haut(p.arts[0]) / page) : 1), 0);
  const n = HDOC.slice(0, CONFORT).map((_, de) => nombre(essai(de)));
  const pages = essai(n.indexOf(Math.min(...n)));
  // Les vraies pages, avec le Seyès : la place libre est partagée entre les exercices de la page.
  feuille.replaceChildren(...pages.map((p, k) => {
    const s = document.createElement('section'); s.className = `ppage${p.long ? ' longue' : ''}`;
    if (!k) s.append(entete);
    if (p.cahier) { const t = document.createElement('h2'); t.textContent = `Évaluation ${p.cahier} : ma réponse`; s.append(t, cahier(Math.floor((PAGE - 14) / C))); return s; }
    let libres = seyes && !p.long ? Math.floor(p.reste / MM / C) : 0;
    p.arts.forEach((x, j) => {
      s.append(x); if (!seyes || p.long || pages[k + 1]?.cahier === Number(x.dataset.k)) return;
      const plus = Math.floor(libres / (p.arts.length - j)); libres -= plus; x.append(cahier(MINI + plus));
    });
    return s;
  }));
  return arts.filter((x) => x.classList.contains('long')).map((x) => Number(x.dataset.k));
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
