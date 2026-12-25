// Les évaluations sur papier : A4 portrait, à la suite, sans couper un exercice, SANS correction (elle n'est même pas écrite dans la page).
import { esc, propre } from './valide.js';
import { poser, grossir, corps } from './fiche.js';
import { docsHtml, questionsHtml, aideHtml, imagesPretes } from './rendu.js';
const MM = 96 / 25.4;
const PAGE = 297 - 10 - 12; // hauteur utile (mm), marges de @page déduites
const HDOC = [95, 85, 75, 65, 55, 45, 38]; // hauteur maximale des documents (mm), du plus grand au plus petit
const CONFORT = 4; // les 4 premières tailles : on choisit la plus grande de celles qui donnent le moins de pages

const arrDocs = (zone) => [...zone.querySelectorAll('.fiche')].map((h) => imagesPretes(h.shadowRoot));
/** evals : [{ ex, matiere, chapitre }]. Renvoie les numéros des évaluations plus longues qu'une page. */
export async function preparer(zone, evals, { lignes = false } = {}) {
  zone.innerHTML = `<div class="feuille"><header class="ptete"><img src="assets/logo.png" alt="" width="76" height="76"><div class="pnom"><span>Prénom : <i></i></span><span>Date : <i></i></span></div></header>
    ${evals.map(({ ex, matiere, chapitre }, k) => (ex.fiche ? `<article class="pex" data-k="${k + 1}"><h2><span class="pno">${esc(ex.n)}</span> ${esc(matiere)} – Évaluation ${k + 1} : ${esc(chapitre)}</h2><div class="fiche"></div>${lignes ? `<div class="plignes">${'<i></i>'.repeat(6)}</div>` : ''}</article>` : `<article class="pex" data-k="${k + 1}"><h2><span class="pno">${esc(ex.n)}</span> ${esc(matiere)} – Évaluation ${k + 1} : ${esc(chapitre)}</h2>
      <p class="pcons">${propre(ex.consigne)}</p><div class="pdocs n${Math.min(3, ex.docs.length)}">${docsHtml(ex)}</div>${questionsHtml(ex)}${aideHtml(ex)}${lignes ? `<div class="plignes">${'<i></i>'.repeat(6)}</div>` : ''}</article>`)).join('')}</div>`;
  // Fiches dessinées par les applis : agrandies pour que le texte atteigne 14 pt (sauf figures en taille réelle).
  zone.querySelectorAll('.pex').forEach((x, k) => { const f = x.querySelector('.fiche'); if (f) { const { fiche } = evals[k].ex; x.fz = poser(f, fiche); x.zmax = evals[k].reelle ? 1 : Math.max(1, 14 * 96 / 72 / corps(x.fz)); grossir(x.fz, x.zmax); } });
  await Promise.all([imagesPretes(zone), ...arrDocs(zone), document.fonts.ready]);
  const tete = zone.querySelector('.ptete').getBoundingClientRect().height, longs = [];
  const arts = [...zone.querySelectorAll('.pex')], page = PAGE * MM - 6;
  const haut = (x) => x.getBoundingClientRect().height;
  // Pour une taille de documents donnée : chaque exercice doit tenir sur une page ; on compte les pages.
  const essai = (de) => {
    longs.length = 0; let pages = 1, reste = page - tete - 12;
    arts.forEach((x, k) => {
      const max = k ? page : page - tete - 12; x.classList.remove('serre', 'long');
      if (x.fz) { // jamais sous la taille prévue par l'appli
        const hote = x.querySelector('.fiche'); hote.removeAttribute('data-long');
        let z = x.zmax; grossir(x.fz, z); while (haut(x) > max && z > 1) { z = Math.max(1, z - 0.04); grossir(x.fz, z); }
        if (haut(x) > max) { x.classList.add('long'); hote.setAttribute('data-long', ''); longs.push(k + 1); }
        const hz = haut(x); if (hz > reste) { pages += Math.max(1, Math.ceil(hz / page)); reste = page - (hz % page); } else reste -= hz;
        return;
      }
      const ok = HDOC.slice(de).some((h) => { x.style.setProperty('--hd', `${h}mm`); return haut(x) <= max; });
      if (!ok) { x.classList.add('serre'); if (haut(x) > max) { x.classList.add('long'); x.style.setProperty('--hd', '75mm'); longs.push(k + 1); } } // texte à 14 pt
      const h = haut(x); if (h > reste) { pages += Math.max(1, Math.ceil(h / page)); reste = page - (h % page); } else reste -= h;
    });
    return pages;
  };
  const n = HDOC.slice(0, CONFORT).map((_, de) => essai(de));
  essai(n.indexOf(Math.min(...n)));
  return longs;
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
