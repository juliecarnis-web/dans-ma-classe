// Papier Seyès en SVG : mêmes lignes, couleurs et proportions que les versos des BEX. Unité : le mm du cahier (carreau de 8 mm).
export const S = { carreau: 8, marge: 16, corps: 4.6 }; // marge de 2 carreaux, comme les versos BEX agrandis
export const POLICE = "'Playwrite FR Moderne', 'Segoe Script', cursive";
export const ROUGE = '#c62828', BLEU = '#1d3fa6';
const r = (v) => Math.round(v * 1000) / 1000;
/** Lignes du Seyès pour une zone de w × h mm. marge = 0 : sans marge. */
export function lignes(w, h, marge = S.marge) {
  let l = `<rect width="${r(w)}" height="${r(h)}" fill="#ffffff"/>`;
  for (let k = 1; k * 2 < h; k++) if (k % 4) l += `<line x1="0" y1="${k * 2}" x2="${r(w)}" y2="${k * 2}" stroke="#c6cdea" stroke-width=".12"/>`;
  for (let x = marge + 8; x < w; x += 8) l += `<line x1="${r(x)}" y1="0" x2="${r(x)}" y2="${r(h)}" stroke="#c6cdea" stroke-width=".12"/>`;
  for (let k = 1; k * 8 < h; k++) l += `<line class="gl" x1="0" y1="${k * 8}" x2="${r(w)}" y2="${k * 8}" stroke="#7d84c4" stroke-width=".25"/>`;
  return l + (marge ? `<line x1="${marge}" y1="0" x2="${marge}" y2="${r(h)}" stroke="#d9403a" stroke-width=".35"/>` : '');
}
const fond = (w, h) => `<rect width="${r(w)}" height="${r(h)}" fill="#ffffff"/>`;
/** Papiers du modelage. « Points » : un point tous les 5 mm ; « Petits carreaux » : 5 mm. */
export const PAPIERS = {
  seyes: { nom: 'Seyès', dessin: (w, h) => lignes(w, h) },
  blanc: { nom: 'Blanc', dessin: fond },
  points: { nom: 'Pointé', dessin: (w, h) => `${fond(w, h)}<defs><pattern id="points" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".42" fill="#4a5688"/></pattern></defs><rect width="${r(w)}" height="${r(h)}" fill="url(#points)"/>` },
  carreaux: { nom: 'Petits carreaux', dessin: (w, h) => { let l = fond(w, h); for (let x = 5; x < w; x += 5) l += `<line x1="${x}" y1="0" x2="${x}" y2="${r(h)}" stroke="#9aa5d6" stroke-width=".18"/>`; for (let y = 5; y < h; y += 5) l += `<line x1="0" y1="${y}" x2="${r(w)}" y2="${y}" stroke="#9aa5d6" stroke-width=".18"/>`; return l; } },
};
export const svg = (w, h, dedans, cls = '') => `<svg class="seyes ${cls}" viewBox="0 0 ${r(w)} ${r(h)}" preserveAspectRatio="xMinYMin meet" xmlns="http://www.w3.org/2000/svg">${dedans}</svg>`;

let cv = null;
const mesure = (t) => { cv ??= document.createElement('canvas').getContext('2d'); cv.font = `400 100px ${POLICE}`; return cv.measureText(t).width / 100 * S.corps; };
/** Coupe un texte en lignes qui tiennent dans « large » mm. */
export function couper(texte, large, m = mesure) {
  const out = []; let l = '';
  for (const mot of texte.split(' ')) { const e = l ? `${l} ${mot}` : mot; if (l && m(e) > large) { out.push(l); l = mot; } else l = e; }
  return [...out, l];
}
const X = S.marge + 2.5;
/** Page de cahier : la date, puis les évaluations. chaque évaluation = son titre, puis « N°… » dans la marge, une ligne plus bas ; renvoie { svg, rangs }.
 *  On prend les plus grands carreaux possibles pour que tout tienne sur l'écran, sans défiler. */
/** taches : lignes ajoutées par l'enseignante, sous les évaluations : { x, couleur, souligne, saute }. reserve : lignes laissées libres pour écrire. mini, large : garder au moins ce nombre de lignes, et cette largeur de texte en mm (les tracés restent alors à leur place, quelle que soit la forme de l'écran). */
export function pageCahier(date, evals, ratio, esc, { taches = [], reserve = 0, mini = 6, large = 0 } = {}) {
  let R = Math.max(6, mini), rendu;
  for (; R < 60; R++) {
    const w = large || R * 8 * ratio; rendu = [];
    let k = 1, ok = true;
    const poser = (texte, no, couleur, nu = false) => couper(texte, w - X - 2.5).forEach((t, j) => { if (mesure(t) > w - X - 1) ok = false; rendu.push({ y: k * 8, t, no: j ? '' : no, couleur, nu }); k++; });
    if (date) { // la suite des évaluations, sur un autre écran, ne la répète pas
      poser(date, '', BLEU); if (rendu.length > 1) ok = false; // la date reste sur une ligne
      if (evals.length) k++; // une ligne sautée après la date
    }
    for (const e of evals) { poser(e.texte, '', ROUGE); rendu.push({ y: k * 8, t: '', no: `N°${e.no}`, couleur: ROUGE }); k++; } // la ligne du numéro sépare aussi les titres
    for (const t of taches) { if (t.saute) k++; poser(t.x, '', t.couleur, !t.souligne); }
    if (!ok || k + reserve > R) continue;
    if (k < R) rendu.forEach((l) => { l.y += 8; }); // s'il reste une ligne, on saute la première
    break;
  }
  const w = Math.max(large, R * 8 * ratio), h = w / ratio;
  const exposants = (t) => esc(t).replace(/ᵉʳ|ᵉ/g, (c) => `<tspan font-size="2.9" dy="-1.6">${c === 'ᵉ' ? 'e' : 'er'}</tspan><tspan dy="1.6">\u200b</tspan>`);
  const trait = (x, y, l) => `<line class="souligne" x1="${r(x)}" y1="${r(y + 1.35)}" x2="${r(x + l)}" y2="${r(y + 1.35)}" stroke="${ROUGE}" stroke-width=".35"/>`;
  const corps = rendu.map(({ y, t, no, couleur, nu }) => {
    const lt = t ? mesure(t.replace(/ᵉ/g, 'e')) : 0, large = no ? mesure(no) : 0, z = Math.min(1, (S.marge - 2.6) / (large || 1)), ln = large * z, xn = S.marge - 1.3 - ln; // le numéro tient toujours dans la marge
    return `${no ? `<text class="no" x="${r(xn)}" y="${y}" fill="${couleur}"${z < 1 ? ` font-size="${r(S.corps * z)}"` : ''}>${esc(no)}</text>${trait(xn, y, ln)}` : ''}${t ? `<text class="lg" x="${X}" y="${y}" fill="${couleur}">${exposants(t)}</text>${nu ? '' : trait(X, y, lt)}` : ''}`;
  }).join('');
  return { rangs: R, large: large || w, haut: h, svg: svg(w, h, `${lignes(w, h)}<g font-family="${POLICE}" font-size="${S.corps}" font-weight="400">${corps}</g>`, 'cahier') };
}
export function dateFr(d = new Date()) {
  const j = d.getDate(), t = `${d.toLocaleDateString('fr-FR', { weekday: 'long' })} ${j === 1 ? '1ᵉʳ' : j} ${d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`;
  return t[0].toUpperCase() + t.slice(1);
}
