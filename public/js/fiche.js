// Une fiche d'exercice dessinée par son appli, affichée telle quelle : ses règles de style restent enfermées avec elle (shadow DOM).
const feuilles = new Map(); // css → feuille partagée
const feuille = (css) => { if (!feuilles.has(css)) { const f = new CSSStyleSheet(); f.replaceSync(css); feuilles.set(css, f); } return feuilles.get(css); };
// Les cadres de la page de l'appli (feuille A4, ombres, marges) ne gardent que leurs couleurs et leurs polices.
const NEUTRE = `:host { display: block; contain: style; }
.cadre { display: block !important; width: auto !important; max-width: none !important; min-width: 0 !important; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; background: none !important; zoom: 1 !important; position: static !important; transform: none !important; overflow: visible !important; }
.xex { margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; background: none !important; max-width: none !important; width: auto !important; break-before: auto !important; break-inside: inherit; }
.xex > .xh, .xlines, .xl, .no-print { display: none !important; }
.xex img, .xex svg { max-width: 100%; } .cache { display: none !important; }
.empile .xitems, .empile .xcells { display: grid !important; grid-template-columns: minmax(0, 1fr) !important; } .empile .xit svg, .empile .xcell svg { width: auto; }
:host([data-long]) .xex { break-inside: auto; } :host([data-long]) :is(li, .xit, figure, tr) { break-inside: avoid; }`;

/** Pose la fiche dans « hote » (un élément vide). Renvoie l'article affiché. */
export function poser(hote, f) {
  const r = hote.attachShadow({ mode: 'open' });
  r.adoptedStyleSheets = [feuille(f.css), feuille(NEUTRE)];
  const esc = (s) => s.replace(/[^\w -]/g, '');
  r.innerHTML = `<div class="zone">${f.parents.map((c) => `<div class="${esc(c)} cadre">`).join('')}${f.html}${'</div>'.repeat(f.parents.length)}</div>`;
  const z = r.firstElementChild;
  Object.assign(z.style, { fontFamily: f.police, fontSize: `${f.taille}px`, lineHeight: f.interligne, color: '#111' });
  z.querySelectorAll('ol > li').forEach((li) => { if (!li.hasAttribute('value')) li.value = [...li.parentElement.children].indexOf(li) + (li.parentElement.start || 1); });
  return z;
}
/** Safari ne sait pas imprimer un texte en colonnes (il remet tout sur une seule, et la page déborde) : les listes en colonnes deviennent des grilles. */
export function sansColonnes(z) {
  for (const e of z.querySelectorAll('ol, ul, div')) {
    const n = Number(getComputedStyle(e).columnCount); if (!(n > 1)) continue;
    const g = getComputedStyle(e).columnGap;
    Object.assign(e.style, { columns: 'auto', display: 'grid', gridAutoFlow: 'column', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${Math.ceil(e.childElementCount / n)}, auto)`, columnGap: g });
  }
}
/** Agrandit toute la fiche, figures comprises. */
export const ZOOM = !!globalThis.CSS?.supports('zoom', '2'); // absent de Firefox avant la version 126
export const grossir = (z, k) => {
  if (ZOOM) { z.style.zoom = k; return; }
  const h = z.getRootNode().host; Object.assign(z.style, { transform: `scale(${k})`, transformOrigin: '0 0', width: `${100 / k}%` }); h.style.height = `${z.offsetHeight * k}px`;
};
/** Taille du texte courant de la fiche (celle qui couvre le plus de lettres), sans agrandissement. */
export function corps(z) {
  const n = new Map(), w = document.createTreeWalker(z, 4);
  while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.closest('svg, .xh, style')) continue; const t = parseFloat(getComputedStyle(e).fontSize); n.set(t, (n.get(t) || 0) + w.currentNode.data.trim().length); }
  return ([...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 15);
}
/** Les questions de la fiche, pour la partager en plusieurs vues. */
export const questions = (z) => [...z.querySelectorAll('.xql > li, .xit, .xqs > li, .xcell')].filter((e) => !e.parentElement.closest('.xql > li, .xit, .xqs > li, .xcell'));
