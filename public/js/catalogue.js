// Les matières et leurs applis. Aucun contenu ici : chapitres et exercices viennent des applis en ligne.
// Ajouter une appli = une ligne ici + son adresse dans adresses.js.
import { ADRESSES } from './adresses.js';
const appli = (id, nom, logo = id) => ({ id, nom, logo: `assets/applis/${logo}.png`, url: ADRESSES[id] });
export const MATIERES = [
  { nom: 'Français', couleur: '#1f5fbf', applis: [appli('orthographe', 'Orthographe'), appli('edl', 'Étude de la langue'), appli('vocabulaire', 'Vocabulaire'), appli('comprehension', 'Compréhension')] },
  { nom: 'Maths', couleur: '#c62828', applis: [appli('calcul-mental', 'Calcul mental'), appli('numeration', 'Numération'), appli('calcul-pose', 'Calcul posé'), appli('problemes', 'Problèmes'), appli('geometrie', 'Géométrie'), appli('grandeurs', 'Grandeurs et mesures')] },
  { nom: 'Histoire · Géo · EMC', couleur: '#22427a', applis: [appli('histoire', 'Histoire', 'hge'), appli('geographie', 'Géographie', 'hge'), appli('emc', 'EMC', 'hge')] },
];
for (const m of MATIERES) for (const a of m.applis) { a.couleur = m.couleur; a.etat = 'attente'; }
export const APPLIS = MATIERES.flatMap((m) => m.applis);
export const appliDe = (id) => APPLIS.find((a) => a.id === id);
