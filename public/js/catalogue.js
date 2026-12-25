// Les matières et leurs applis. Aucun contenu ici : chapitres et exercices viennent des applis en ligne.
// Ajouter une appli = une ligne ici + son adresse dans adresses.js.
import { ADRESSES } from './adresses.js';
// Couleurs de chaque domaine : celles de son appli (css/theme.css ou style.css, --subject, --subject-soft, --subject-ink), et le texte lisible posé dessus.
// Calcul posé : le rouge de Numération, choisi par l'enseignante.
const TEINTES = {
  orthographe: ['#33702a', '#ebf3e7', '#23501c'], edl: ['#2855a6', '#e9eef9', '#1d3f7d'], vocabulaire: ['#d6005c', '#fde7f0', '#a10045'], comprehension: ['#c4520a', '#ffefe2', '#9a3d04'],
  'calcul-mental': ['#141414', '#f1efe8', '#141414'], numeration: ['#c62828', '#fdecea', '#8e1b1b'], 'calcul-pose': ['#c62828', '#fdecea', '#8e1b1b'], problemes: ['#e8a317', '#fdf1d6', '#7a4f00', '#2b1c00'], geometrie: ['#3f7f1f', '#eaf4e2', '#2c5c14'], grandeurs: ['#163a9c', '#e6edfb', '#0f2a73'],
  histoire: ['#1f3f75', '#e7f0fb', '#17305a'], geographie: ['#8cc152', '#eef7e5', '#2e5e16', '#17330c'], emc: ['#50565d', '#eceef0', '#33383d'],
};
const appli = (id, nom, logo = id) => ({ id, nom, logo: `assets/applis/${logo}.png`, url: ADRESSES[id] });
export const MATIERES = [
  { nom: 'Français', couleur: '#1f5fbf', applis: [appli('orthographe', 'Orthographe'), appli('edl', 'Étude de la langue'), appli('vocabulaire', 'Vocabulaire'), appli('comprehension', 'Compréhension')] },
  { nom: 'Maths', couleur: '#c62828', applis: [appli('calcul-mental', 'Calcul mental'), appli('numeration', 'Numération'), appli('calcul-pose', 'Calcul posé'), appli('problemes', 'Problèmes'), appli('geometrie', 'Géométrie'), appli('grandeurs', 'Grandeurs et mesures')] },
  { nom: 'Histoire · Géo · EMC', couleur: '#22427a', applis: [appli('histoire', 'Histoire', 'hge'), appli('geographie', 'Géographie', 'hge'), appli('emc', 'EMC', 'hge')] },
];
for (const m of MATIERES) for (const a of m.applis) { [a.couleur, a.pastel, a.encre, a.surcouleur = '#ffffff'] = TEINTES[a.id]; a.etat = 'attente'; }
export const APPLIS = MATIERES.flatMap((m) => m.applis);
/** Couleurs du domaine, pour un attribut style. */
export const teinte = (a) => `--c:${a.couleur};--doux:${a.pastel};--encre:${a.encre};--sur:${a.surcouleur}`;
export const appliDe = (id) => APPLIS.find((a) => a.id === id);
