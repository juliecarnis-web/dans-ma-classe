// Exercices de TEST pour l'Histoire (inventés : aucun ne vient du manuel). Attendus par tests/e2e.py.
//   node tests/exercices-essai.mjs <dossier essai/cycle3>   remplace ceux d'Histoire CM2 dans le site d'essai, avant « chiffrer »
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const q = (q, c) => ({ q, c }), doc = { app: 'd00-caricature' };
export const EXERCICES = [
  { n: '00', sf: 'identifier', consigne: 'Voici un exercice de test. Observe le document, puis réponds dans ton cahier.', docs: [doc], blocs: [{ items: [q('Quelle scène est représentée ?', 'La prise de la Bastille.'), q('Quand a-t-elle lieu ?', '14 juillet 1789.')] }, { titre: 'Pour aller plus loin', mental: true, items: [q('Imagine les bruits que l’on entend.', 'Des cris, des tirs.')] }] },
  { n: '01', sf: 'presenter', consigne: 'Voici un exercice de test. Compare les deux documents.', docs: [doc, doc], blocs: [{ items: [q('Quel document est un texte ?', 'Le document 2.'), q('Lequel est une image ?', 'Le document 1.')] }], aide: { titre: 'Des mots pour t’aider', texte: 'Regarde d’abord la légende.' } },
  { n: '02', sf: 'expliquer', consigne: 'Voici un très long exercice de test.', docs: [doc], blocs: [{ items: Array.from({ length: 14 }, (_, k) => q(`Question ${k + 1} de l’exercice de test : explique en une ou deux phrases complètes ce que tu comprends, puis donne un exemple précis tiré du document et compare-le avec ce que tu sais déjà.`, `Réponse ${k + 1} : une ou deux phrases complètes, avec un exemple précis tiré du document.`)) }] },
  { n: '13', sf: 'situer', consigne: 'Voici un exercice de test. Réponds dans ton cahier.', docs: [doc], blocs: [{ items: [q('En quelle année la République est-elle proclamée ?', 'En 1792.'), q('Combien d’années après 1789 ?', 'Trois ans.')] }] },
  { n: '14', sf: 'decrire', consigne: 'Voici un exercice de test pour le modelage.', docs: [doc], blocs: [{ items: [q('Qui vois-tu ?', 'Trois personnages.'), q('Que font-ils ?', 'L’un porte les autres.')] }] },
  { n: '25', sf: 'justifier', consigne: 'Voici un exercice de test.', docs: [doc], blocs: [{ items: [q('Que montre ce document ?', 'Une caricature.'), q('Justifie ta réponse.', 'Les personnages sont exagérés.')] }] },
];
if (process.argv[2]) {
  const f = join(process.argv[2], 'prive/cm2/histoire/exercices.json'), o = JSON.parse(readFileSync(f, 'utf8'));
  writeFileSync(f, JSON.stringify({ ...o, EXERCICES })); console.log('✓ exercices de test posés pour Histoire CM2');
}
