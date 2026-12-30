// Tâches écrites par l'enseignante : leur présentation, la même au menu et pendant la projection.
import { COULEURS } from './stylo.js';
import { lireForme } from './menu.js';
/** Boutons : couleurs (au tableau, ce sont celles du stylo), souligner, sauter une ligne. */
export const outilsTache = (couleurs) => `<span class="formes" role="group" aria-label="Présentation de la tâche">${couleurs ? Object.entries(COULEURS).map(([n, c]) => `<button type="button" class="coul" data-c="${n}" style="--c:${c}" aria-label="En ${n}" title="En ${n}"></button>`).join('') : ''}<button type="button" class="btn clair" data-f="souligne"><u>Souligner</u></button><button type="button" class="btn clair" data-f="saute" title="Laisser une ligne vide avant cette tâche">↵ Sauter une ligne</button></span>`;
export const styleTache = (t) => { const f = lireForme(t.f); return `color:${COULEURS[f.couleur]}${f.souligne ? `;text-decoration:underline ${COULEURS.rouge}` : ''}`; };
/** Pour le cahier. */
export const pourCahier = (t) => { const f = lireForme(t.f); return { ...f, x: t.x, couleur: COULEURS[f.couleur] }; };
