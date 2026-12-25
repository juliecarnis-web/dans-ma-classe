// Affichage d'un exercice reçu d'une appli (écran et papier). Tout le HTML passe par propre().
import { esc, propre } from './valide.js';
export const nbQuestions = (ex) => ex.blocs.reduce((s, b) => s + b.items.length, 0);
export const docsHtml = (ex) => ex.docs.map((d, k) => `<figure class="doc"><img src="${esc(d.url)}" alt="${esc(d.alt)}"><figcaption>${ex.docs.length > 1 ? `<b>Doc. ${k + 1}.</b> ` : ''}${propre(d.legende)}</figcaption></figure>`).join('');
/** Questions de « de » à « a » (non compris). corr : avec la correction. */
export function questionsHtml(ex, { de = 0, a = Infinity, corr = false } = {}) {
  let k = 0;
  return ex.blocs.map((b) => {
    const debut = k, li = b.items.map((it, j) => { const i = k++; return i < de || i >= a ? '' : `<li value="${j + 1}" data-q="${i}"><span class="q">${propre(it.q)}</span>${corr ? `<span class="corr">${propre(it.c)}</span>` : ''}</li>`; }).join('');
    return li ? `${b.titre && debut >= de ? `<p class="bt">${propre(b.titre)}</p>` : ''}<ol class="ql${b.items.length === 1 ? ' seule' : ''}${b.mental ? ' mental' : ''}">${li}</ol>` : '';
  }).join('');
}
export const aideHtml = (ex) => (ex.aide ? `<div class="aide"><b>${propre(ex.aide.titre)} :</b> ${propre(ex.aide.texte)}</div>` : '');
export const imagesPretes = (z) => Promise.all([...z.querySelectorAll('img')].map((im) => im.decode().catch(() => {})));
