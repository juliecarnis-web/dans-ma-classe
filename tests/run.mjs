// npm test : règles du menu et du lien, confidentialité du code, cohérence des fichiers.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { MAX, vide, nettoyer, coder, decoder, protegees, ecrans, estVide, ecrireReglages, lireReglages, coderJour, decoderJour, nettoyerJour, jourVide } from '../public/js/menu.js';
import { ADRESSES } from '../public/js/adresses.js';
import { APPLIS } from '../public/js/catalogue.js';
import { couper, lignes, dateFr } from '../public/js/seyes.js';
import { chapitresOk, listeOk, exerciceOk } from '../public/js/valide.js';
let ok = 0, ko = 0; const t = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
const IDS = APPLIS.map((a) => a.id), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const plein = nettoyer({ e: IDS.map((a) => ({ a, c: '01', n: '13' })), m: [{ a: 'edl', c: '2', n: 'A12' }], l: [{ a: 'emc', c: '03' }], x: IDS.flatMap((a) => [{ a, c: '1', t: 'c' }, { a, c: '1', t: 'p', n: '10' }]) }, IDS);
t(plein.e.length === 13 && plein.x.length === 26 && plein.m.length === 1 && plein.l.length === 1, 'évaluations et entraînements sans limite, un modelage, une leçon');
t(eq(decoder(coder(plein), IDS), plein), 'lien → menu identique');
t(coder(plein).length < 1200 && /^[A-Za-z0-9_.,:;-]+$/.test(coder(plein)), 'lien court, sans caractère spécial');
t(estVide(decoder('e:inconnue.1.2;l:emc;z:1;m:edl.<b>.2;__proto__:a', IDS)), 'lien abîmé ignoré');
const sale = nettoyer({ e: [{ a: 'emc', c: '1', n: '2', mdp: 'secret', consigne: 'texte' }] }, IDS);
t(eq(sale.e[0], { a: 'emc', c: '1', n: '2' }), 'le menu ne garde que des identifiants');
t(eq(protegees({ ...vide(), l: [{ a: 'emc', c: '1' }], x: [{ a: 'edl', c: '1', t: 'c' }, { a: 'histoire', c: '1', t: 'p', n: '1' }] }), ['histoire']), 'mot de passe demandé seulement quand il le faut');
t(ecrans(plein).length === 30 && eq(ecrans(plein).slice(0, 3).map((x) => [x.type, x.evals?.length]), [['cahier', 7], ['cahier', 6], ['modelage', undefined]]) && ecrans({ ...vide(), e: plein.e.slice(0, 7) }).length === 1, 'cahier : 7 évaluations par écran, puis un écran par élément');
{ const l = Array.from({ length: 60 }, (_, k) => ({ a: 'edl', c: '1', n: String(k) })), g = nettoyer({ e: l, x: l.map((i) => ({ ...i, t: 'p' })) }, IDS); t(g.e.length === 60 && g.x.length === 60 && eq(decoder(coder(g), IDS), g), 'longues listes : menu → lien → menu'); }
t(IDS.length === 13 && IDS.every((i) => ADRESSES[i]) && eq([...IDS].sort(), Object.keys(ADRESSES).sort()), '13 applis, chacune avec son adresse');
for (const u of Object.values(ADRESSES)) t(/^https:\/\/[a-z0-9-]+\.vercel\.app\/$/.test(u), `adresse ${u}`);
for (const a of APPLIS) t(existsSync(new URL(`../public/${a.logo}`, import.meta.url)), a.logo);
t(eq(couper('aa bb cc', 5, (s) => s.length), ['aa bb', 'cc']), 'coupe des lignes');
t(dateFr(new Date(2027, 0, 1)) === 'Vendredi 1ᵉʳ janvier 2027' && dateFr(new Date(2026, 11, 25)) === 'Vendredi 25 décembre 2026', 'date en français');
const s = lignes(80, 40); t(['#c6cdea', '#7d84c4', '#d9403a'].every((c) => s.includes(c)) && (s.match(/class="gl"/g) || []).length === 4, 'Seyès : mêmes lignes et couleurs que les BEX');
t(chapitresOk([['01', 'x']]) && !chapitresOk([['01']]) && !chapitresOk([]) && !chapitresOk('x') && !listeOk([{ n: 1 }]), 'formes refusées');
const ex = { n: '1', titre: '', consigne: '', docs: [{ image: new Blob([], { type: 'image/png' }), legende: '', alt: '' }], blocs: [{ titre: '', items: [{ q: '', c: '' }] }], aide: null };
t(exerciceOk(ex) && !exerciceOk({ ...ex, docs: [{ image: new Blob([], { type: 'image/svg+xml' }), legende: '', alt: '' }] }) && !exerciceOk({ ...ex, blocs: [{ items: 3 }] }) && !exerciceOk(null), 'exercice : forme contrôlée');
const r = ecrireReglages({ p: { classCfg: { mode: 'qcm', levels: [1, 3], count: 8, side: true } }, s: 'QCM · Niveau 1' }), avec = nettoyer({ x: [{ a: 'emc', c: '01', t: 'c', r }] }, IDS);
t(avec.x[0].r === r && eq(decoder(coder(avec), IDS), avec) && /^[A-Za-z0-9_.,:;-]+$/.test(coder(avec)) && lireReglages(r).prefs.classCfg.count === 8, 'réglages de « En classe » : menu → lien → menu');
for (const m of [{ p: { classCfg: { mode: '<img src=x onerror=1>' } } }, { p: { a: '"' } }, { p: {}, a: '#prof' }, { p: { constructor$: 1 } }]) t(!nettoyer({ x: [{ a: 'emc', c: '01', t: 'c', r: ecrireReglages(m) }] }, IDS).x[0].r, 'réglages douteux ignorés');
t(/@page \{ size: A4 portrait; margin: 0; \}/.test(readFileSync(new URL('../public/css/style.css', import.meta.url), 'utf8')), 'PDF : pas de place pour le titre, l’adresse et la date du navigateur');
// Compréhension : anciens codes de chapitres (01 à 08 → 0 à 7)
const CO = [...new Set([...IDS, 'comprehension', 'orthographe'])], rA = ecrireReglages({ p: { classCfg: { ids: ['04', '05'], mode: 'qcm' } }, s: 'QCM' });
const vieux = { e: [{ a: 'comprehension', c: '04', n: '34' }, { a: 'orthographe', c: '04', n: '41' }, { a: 'comprehension', c: '3', n: '34' }], l: [{ a: 'comprehension', c: '01' }], x: [{ a: 'comprehension', c: '08', t: 'c', r: rA }, { a: 'orthographe', c: '04', t: 'c', r: rA }] }, conv = nettoyer(vieux, CO);
t(eq(conv.e, [{ a: 'comprehension', c: '3', n: '34' }, { a: 'orthographe', c: '04', n: '41' }]) && conv.l[0].c === '0' && conv.x[0].c === '7', 'anciens codes de Compréhension convertis, sans doublon ; les autres applis gardent les leurs');
t(eq(lireReglages(conv.x[0].r).prefs.classCfg, { ids: ['3', '4'], mode: 'qcm' }) && conv.x[1].r === rA, 'réglages « En classe » de Compréhension convertis aussi');
t(eq(nettoyer(conv, CO), conv) && eq(decoder('e:comprehension.04.34;l:comprehension.01', CO), { ...vide(), e: [{ a: 'comprehension', c: '3', n: '34' }], l: [{ a: 'comprehension', c: '0' }] }), 'conversion : ancien lien compris, une seconde lecture ne change rien');
const seul = { ...jourVide(), aprem: plein }, deux = { matin: avec, aprem: plein };
t(coderJour({ ...jourVide(), matin: plein }) === `m=${coder(plein)}` && coderJour(seul) === `a=${coder(plein)}`, 'lien : matin seul, ou après-midi seul');
t(eq(decoderJour(coderJour(deux), IDS), deux) && eq(decoderJour(coderJour(seul), IDS), seul), 'lien : matin et après-midi retrouvés, chacun à sa place');
t(eq(nettoyerJour(plein, IDS), { matin: plein, aprem: vide() }) && eq(nettoyerJour(deux, IDS), deux) && eq(nettoyerJour(null, IDS), jourVide()), 'ancien menu enregistré : devient celui du matin');
const papier = readFileSync(new URL('../public/js/papier.js', import.meta.url), 'utf8'), sans = new Function(`${papier.match(/export const (sansCahier = [\s\S]*?, ''\);)/)[1].replace(/^/, 'const ')} return sansCahier;`)();
for (const [x, y] of [['Puis réponds dans ton cahier.', 'Puis réponds.'], ['Réponds dans ton cahier, en établissant', 'Réponds, en établissant'], ['Question à rédiger dans ton cahier : raconte', 'Question à rédiger : raconte'], ['Dans ton cahier, rédige un texte.', 'Rédige un texte.'], ['Texte des cahiers de doléances', 'Texte des cahiers de doléances'], ['Trace sur les carreaux de ton cahier.', 'Trace sur les carreaux de ton cahier.']]) t(sans(x) === y, `Seyès : « ${x} »`);
const src = Object.fromEntries(readdirSync(new URL('../public/js/', import.meta.url)).map((f) => [f, readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')]));
const tout = Object.values(src).join('\n');
t(!/postMessage\([^;]*['"]\*['"]/.test(tout), 'aucun postMessage vers *');
t(!/sessionStorage|document\.cookie|indexedDB/.test(tout), 'ni sessionStorage, ni cookie, ni base locale');
t((tout.match(/localStorage\.setItem/g) || []).length === 1 && [...tout.matchAll(/ecrire\((.*?),/g)].every((m) => /^'menu'|^'trousseau'|^'lignes'|^`chap:|^k$|^k,/.test(m[1])), 'localStorage : menu, chapitres et trousseau chiffré seulement');
t(!/['"]correction|consigne:/i.test(src['papier.js']) && !/corr/.test(src['papier.js']), 'le PDF ne connaît pas les corrections');
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const a of APPLIS) t(contraste(a.couleur, a.surcouleur) >= 4.5 && contraste(a.encre, a.pastel) >= 4.5, `couleurs lisibles : ${a.nom}`);
// Le trousseau
const T = await import('../public/js/trousseau.js'), secret = 'quatre mots sans rapport';
const b1 = await T.creer(secret, { edl: 'mdp-edl-é' }), b2 = await T.retenir('emc', 'mdp-emc');
t(T.forme(b2) && !/mdp-|quatre|edl|emc/.test(JSON.stringify(b2)) && b1.iv !== b2.iv && b2.tours >= 600000, 'trousseau : bloc illisible, sel et iv neufs');
T.fermer(); t(!T.ouvert() && T.motDe('edl') === '' && (await T.retenir('x', 'y')) === null, 'trousseau fermé : plus rien en mémoire');
t(!(await T.ouvrir('quatre mots sans raport', b2)) && !T.ouvert(), 'trousseau : mauvais mot de passe refusé');
t(await T.ouvrir(` ${secret} `, b2) && T.motDe('edl') === 'mdp-edl-é' && T.motDe('emc') === 'mdp-emc' && T.motDe('constructor') === '', 'trousseau : mots de passe retrouvés');
T.fermer(); t(!(await T.ouvrir(secret, { ...b2, bloc: b2.bloc.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) })), 'trousseau modifié : refusé');
t(![null, {}, { ...b2, tours: 1 }, { ...b2, sel: '<b>' }, { ...b2, v: 2 }].some(T.forme) && !T.assezLong('court') && T.assezLong(secret), 'trousseau : forme et longueur contrôlées');
t(!/ecrire\([^)]*(connus|mdp|motDe)/.test(src['app.js']) && !/console\./.test(src['trousseau.js'] + src['app.js']), 'aucun mot de passe écrit en clair');
// Lignes de Seyès proposées
const { proposer } = await import('../public/js/lignes.js'), q = (...l) => l.map((t) => (typeof t === 'string' ? { t } : t));
for (const [nom, min, max, x] of [
  ['3 fractions', 4, 7, { appli: 'calcul-mental', consigne: 'Donne l’écriture décimale.', questions: [{ t: 'a) 14', fraction: true }, { t: 'b) 34', fraction: true }, { t: 'c) 54', fraction: true }] }],
  ['10 calculs', 5, 10, { appli: 'calcul-mental', consigne: 'Calcule.', questions: q(...Array(10).fill('a) 790,6 + 0,1 =')) }],
  ['3 multiplications posées', 4, 7, { appli: 'calcul-pose', consigne: 'Pose et effectue.', questions: q('a) 346 × 4', 'b) 582 × 3', 'c) 709 × 5') }],
  ['recopier et réécrire 2 phrases', 8, 11, { appli: 'edl', consigne: 'Recopie les phrases. Souligne les noms, entoure les adjectifs, puis réécris chaque phrase en changeant le genre.', questions: q('1. Le jeune explorateur courageux gravit un sentier escarpé malgré le vent glacé.', '2. Cette brillante scientifique australienne présente une découverte exceptionnelle devant toute l’équipe.') }],
  ['3 nombres en lettres à encadrer', 8, 10, { appli: 'numeration', consigne: 'Pour chaque nombre : écris le nombre en lettres, puis encadre le nombre.', questions: q('a) 4 250 300', 'b) 5 360 100', 'c) 6 070 450') }],
  ['5 mots à retrouver', 5, 8, { appli: 'comprehension', consigne: 'Qui est désigné par les mots surlignés ?', questions: q('« certains »', '« Le souverain »', '« Beaucoup »', '« le roi »', '« ce monarque »') }],
  ['un problème', 8, 12, { appli: 'problemes', consigne: 'Résous.', questions: [] }],
  ['un texte à rédiger', 9, 14, { appli: 'histoire', consigne: 'Rédige un texte pour présenter ce document.', questions: [] }],
]) { const n = proposer(x); t(n >= min && n <= max, `lignes proposées, ${nom} : ${n}`); }
// Plusieurs exercices par feuille
const { repartir } = await import('../public/js/papier.js'), page = () => 100, groupes = (H, seul = H.map(() => false), pl = page) => JSON.stringify(repartir(H.map((h) => (Array.isArray(h) ? h : [h, h])), seul, pl).map((g) => g.l));
t(groupes([50, 50, 50, 50]) === '[[0,1],[2,3]]', 'feuilles : deux par page, dans l’ordre du menu');
t(groupes([70, 60, 30, 40]) === '[[0,2],[1,3]]', 'feuilles : ordre changé seulement pour gagner une page');
t(groupes([70, 80, 60]) === '[[0],[1],[2]]', 'feuilles : trop grands pour aller ensemble');
t(groupes([[60, 50], [55, 50]]) === '[[0,1]]' && repartir([[60, 50], [55, 50]], [false, false], page)[0].v === 1, 'feuilles : un peu réduits pour tenir à deux');
t(groupes([30, 150, 30], [false, true, false]) === '[[0,2],[1]]', 'feuilles : un exercice long garde la sienne');
t(groupes([50, 45, 30], undefined, (k) => (k ? 100 : 70)) === '[[0],[1,2]]', 'feuilles : place de l’en-tête comptée');
{ const H = Array.from({ length: 40 }, (_, k) => (k % 2 ? 38 : 60)).map((h) => [h, h]), a = Date.now(), G = repartir(H, H.map(() => false), page); t(G.length === 20 && eq(G.flatMap((g) => g.l).sort((x, y) => x - y), H.map((_, k) => k)) && Date.now() - a < 500, 'feuilles : 40 exercices, vite et sans en perdre'); }
console.log(`${ko ? '' : '✓ '}${ok} contrôles, ${ko} échec(s).`); process.exit(ko ? 1 : 0);
