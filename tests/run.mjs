// npm test : règles du menu et du lien, confidentialité du code, cohérence des fichiers.
import { readFileSync, readdirSync } from 'node:fs';
import { MAX, vide, nettoyer, coder, decoder, protegees, ecrans, estVide, ecrireReglages, lireReglages, coderJour, decoderJour, nettoyerJour, jourVide, ensemble, niveauxDe, pistes, lireForme, tache, MAX_MISSIONS, nettoyerCours, noterCours, suiteCours, reprendre, auMenu } from '../public/js/menu.js';
import { SITES } from '../public/js/sites.js';
import { APPLIS, recevoir, appliDe, serrureDe, contraste, teintesDe, matieresDe, niveauxOuverts, nomNiveau, moduleDe } from '../public/js/catalogue.js';
import { idAppli, classeOk, niveauDe, normale } from '../public/js/niveaux.js';
import { couper, lignes, dateFr } from '../public/js/seyes.js';
import { chapitresOk, listeOk, exerciceOk, catalogueOk, missionsOk, adresseMissions, seanceOk, reglagesOk } from '../public/js/valide.js';
let ok = 0, ko = 0; const t = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
// Un catalogue comme celui du site unique (deux niveaux, des applis « Bientôt »)
const mat = (nom, couleur, ids, n) => ({ nom, couleur, applis: ids.map((id) => ({ id, nom: id, logo: `logos/${id}.png`, url: id.startsWith('b-') ? null : `${n}/${id}/` })) });
const niv = (id, couleur, f = (x) => x) => ({ id, nom: id.toUpperCase(), couleur, matieres: [mat('Français', '#1f4fbf', f(['b-dictees', 'edl', 'orthographe', 'vocabulaire', 'comprehension']), id), mat('Mathématiques', '#c62828', f(['calcul-mental', 'numeration', 'calcul-pose', 'problemes', 'geometrie', 'grandeurs']), id), mat('Matières à faible horaire', '#2e7d32', f(['histoire', 'geographie', 'emc', 'b-sciences']), id)] });
const CAT = { v: 1, site: 'cycle3', nom: 'Essai', coffreCommun: true, niveaux: [niv('cm1', '#0f766e', (l) => l.slice(0, 2)), niv('cm2', '#6a3fb5')] };
const eqs = (a, b) => JSON.stringify(a) === JSON.stringify(b);
t(APPLIS.length === 0 && recevoir(SITES[0], CAT) && eqs(matieresDe('cm2').map((m) => m.applis.length), [4, 6, 3]) && APPLIS.length === 18 && eqs(niveauxOuverts(), ['cm1', 'cm2']) && nomNiveau('ce2') === 'CE2', 'catalogue : les 13 applis de CM2 et les 5 de CM1, chacune à son niveau, sans les « Bientôt »');
const CM2 = APPLIS.filter((a) => a.niveau === 'cm2'), IDS = CM2.map((a) => a.id), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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
for (const s of SITES) t(/^https:\/\/[a-z0-9.-]+\/$/.test(s.url), `adresse ${s.url}`);
for (const a of APPLIS) t(a.url === `${SITES[0].url}${a.niveau}/${a.id.split('@')[0]}/` && a.logo.startsWith(SITES[0].url) && serrureDe(a) === 'site-cycle3', `${a.id} : adresse et mot de passe du site`);
t(eq(matieresDe('cm2').map((m) => m.nom), ['Français', 'Mathématiques', 'Matières à faible horaire']) && eq(IDS.slice(0, 2), ['edl', 'orthographe']), 'matières et applis dans l’ordre du site');
{ const m = (f) => { const c = JSON.parse(JSON.stringify(CAT)); f(c, c.niveaux[1].matieres[0].applis[1]); return c; };
  for (const [nom, f] of Object.entries({ 'adresse étrangère': (c, a) => { a.url = 'https://x.fr/'; }, 'adresse //': (c, a) => { a.url = '//x.fr/a/'; }, 'adresse ..': (c, a) => { a.url = '../a/'; }, 'logo étranger': (c, a) => { a.logo = 'https://x.fr/a.png'; }, 'logo ..': (c, a) => { a.logo = '../a.png'; }, identifiant: (c, a) => { a.id = '__proto__'; }, couleur: (c) => { c.niveaux[0].couleur = 'red'; }, niveau: (c) => { c.niveaux[0].id = 'sixieme'; }, version: (c) => { c.v = 2; }, nom: (c, a) => { a.nom = 3; } })) t(catalogueOk(CAT) && !catalogueOk(m(f)), `catalogue refusé : ${nom}`);
  t(![null, [], 'x', {}].some(catalogueOk) && !recevoir(SITES[0], { ...CAT, site: 'autre' }) && APPLIS.length === 18, 'catalogue d’un autre site : ignoré, le bon reste');
  const seule = appliDe('edl'); recevoir(SITES[0], m((c, a) => { a.nom = 'Nouveau nom'; })); t(appliDe('edl') === seule && seule.nom === 'Nouveau nom', 'catalogue relu : l’appli garde ses chapitres, son nom est mis à jour'); recevoir(SITES[0], { ...CAT, coffreCommun: false }); t(serrureDe(appliDe('edl')) === 'edl', 'site sans coffre commun : un mot de passe par appli'); recevoir(SITES[0], CAT); }
t(appliDe('inconnue').url === null && appliDe('constructor').url === null && idAppli('calcul-mental') && !['__proto__', 'A', '', 3, null, 'a b'].some(idAppli) && eq(decoder('l:sciences.1', idAppli).l, [{ a: 'sciences', c: '1' }]), 'appli absente du catalogue : gardée dans le menu, sans adresse');
for (const c of ['#ffe066', '#000000', '#ffffff', '#777777', '#2e7d32', '#8cc152']) { const [a, pale, encre, sur] = teintesDe(c); t(contraste(encre, pale) >= 4.5 && contraste(a, sur) >= 4.5, `couleurs lisibles pour une nouvelle appli : ${c}`); }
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
// Les niveaux
t(eq(['numeration', 'numeration@cm1'].map(niveauDe), ['cm2', 'cm1']) && normale('edl@cm2') === 'edl' && idAppli('edl@cm1') && !['edl@6e', 'edl@', 'edl@cm1@cm2', '@cm1'].some(idAppli), 'niveau d’une appli ; sans niveau : CM2');
{ const N = nettoyer({ e: [{ a: 'edl@cm1', c: '1', n: '3' }, { a: 'edl', c: '1', n: '3' }, { a: 'edl@cm2', c: '1', n: '4' }, { a: 'edl@6e', c: '1', n: '4' }], m: [{ a: 'edl@ce2', c: '1', n: '1' }, { a: 'edl@cm1', c: '1', n: '1' }, { a: 'edl@cm1', c: '1', n: '2' }, { a: 'edl', c: '1', n: '1' }], l: [{ a: 'emc', g: 1, c: '1' }, { a: 'emc@cm1', g: 1, c: '2' }], x: [{ a: 'edl@cm1', c: '1', t: 'c' }], k: { l: 1, m: 0, z: 1, x: 5 } }, idAppli);
  t(eq(N.e.map((i) => i.a + i.n), ['edl@cm13', 'edl3', 'edl4']), 'même exercice à deux niveaux : deux éléments');
  t(eq(N.m.map((i) => i.a), ['edl@ce2', 'edl@cm1', 'edl']) && eq(N.l.map((i) => [i.a, i.g, i.c]), [['emc', 1, '1'], ['emc@cm1', 1, '2']]), 'trois niveaux : un modelage chacun, et deux leçons pour toute la classe');
  t(eq(N.k, { m: 0, l: 1 }) && eq(decoder(coder(N), idAppli), N) && coder(N).includes('l:emc@cm2-tous.1') && coder(N).endsWith(';k:m0,l1') && /^[A-Za-z0-9_.,:;@-]+$/.test(coder(N)), `lien à plusieurs niveaux : ${coder(N)}`);
  t(eq([...niveauxDe({ matin: N, aprem: vide() })].sort(), ['ce2', 'cm1', 'cm2']) && protegees(N).includes('edl@cm1') && protegees(N).includes('edl'), 'niveaux du menu, applis à ouvrir séparées');
  t(ensemble(vide(), 'l', ['cm1', 'cm2']) && !ensemble(vide(), 'l', ['ce2', 'cm1']) && !ensemble(N, 'm', ['cm1', 'cm2']) && ensemble(N, 'l', ['ce2', 'cm1']) && ensemble(vide(), 'l', ['cm2']), 'ensemble dans un même cycle, chacun son rythme sinon, sauf choix de l’enseignante');
  t(estVide({ ...vide(), k: { l: 1 } }) && !coder(plein).includes('@'), 'un menu de CM2 garde le lien d’avant'); }
t(eq([null, [], ['x'], ['cm2', 'ce2', 'cm1', 'cm1'], 'cm1'].map(classeOk), [['cm2'], ['cm2'], ['cm2'], ['ce2', 'cm1', 'cm2'], ['cm2']]), 'ma classe : un, deux, trois niveaux, dans l’ordre');
// Projection : une piste par niveau
{ const N = nettoyer({ e: [{ a: 'edl', c: '1', n: '3' }, { a: 'edl@cm1', c: '1', n: '4' }], l: [{ a: 'emc', g: 1, c: '1' }, { a: 'edl@ce2', c: '1' }], n: [{ v: 'cm1', x: 'Dictée' }] }, idAppli), noms = (c) => pistes(N, c).map((x) => [x.id, ecrans(x.menu).map((e) => e.type).join()]);
  t(eq(noms(['cm1', 'cm2']), [['tous', 'apprendre'], ['cm1', 'cahier'], ['cm2', 'cahier']]) && eq(noms(['ce2', 'cm1', 'cm2'])[1], ['ce2', 'apprendre']), 'une piste par niveau, une pour toute la classe');
  t(pistes(N, ['cm2']).length === 1 && pistes(N, ['cm2'])[0].menu === N && pistes(N, ['cp', 'ce1'])[0].id === 'tous' && pistes(vide(), ['cm1', 'cm2']).length === 1, 'un seul niveau : le menu entier, comme avant'); }
// Tâches écrites par l'enseignante
{ const N = nettoyer({ e: [{ a: 'edl', c: '1', n: '3' }], n: [{ v: 'cm2', x: '  Dictée \n bilan n° 4 : « l’été », ça & là ; 100 % <b>' }, { v: 'cm1', x: 'Poésie' }, { v: '6e', x: 'non' }, { v: 'cm2', x: ' ' }, { v: 'cm2', x: 5 }, null, { v: 'cm2', x: 'a'.repeat(300) }, ...Array(20).fill({ v: 'ce2', x: 'x' })] }, idAppli);
  t(N.n[0].x === 'Dictée bilan n° 4 : « l’été », ça & là ; 100 % <b>' && N.n[1].v === 'cm1' && N.n[2].x.length === 120 && N.n.length === 15 && N.n.every((x) => eq(Object.keys(x), ['v', 'x'])), 'tâches : une ligne, 120 lettres, 12 par niveau, rien d’autre');
  t(eq(decoder(coder(N), idAppli), N) && /^[A-Za-z0-9_.,:;@-]+$/.test(coder(N)), 'tâches : menu → lien → menu, accents compris');
  t(!('n' in decoder('e:edl.1.3;n:cm2.%%%,cm2,cm2.gICA', idAppli)) && !('n' in vide()), 'tâches abîmées dans le lien : ignorées');
  const F = nettoyer({ n: [{ v: 'cm2', x: 'a', f: 'rsl' }, { v: 'cm2', x: 'b', f: 'l' }, { v: 'cm2', x: 'c', f: 'zz"<' }, { v: 'cm2', x: 'd', f: 5 }, { v: 'cm2', x: 'e', f: '' }] }, idAppli);
  t(eq(F.n.map((x) => x.f ?? null), ['rsl', 'l', null, null, null]) && eq(decoder(coder(F), idAppli), F) && eq(lireForme('rsl'), { couleur: 'rouge', souligne: true, saute: true }) && eq(tache('cm2', 'a', lireForme('nl')), { v: 'cm2', x: 'a', f: 'nl' }) && eq(tache('cm2', 'a', lireForme()), { v: 'cm2', x: 'a' }), 'tâches : couleur, souligné et ligne sautée, dans le menu et le lien');
  const seules = nettoyer({ n: [{ v: 'cm2', x: 'Dictée bilan' }] }, idAppli); t(!estVide(seules) && eq(ecrans(seules).map((x) => [x.type, x.no, x.sur]), [['cahier', 1, 1]]) && eq(decoderJour(coderJour({ ...jourVide(), aprem: seules }), idAppli).aprem, seules), 'une tâche seule suffit pour avoir un cahier et un lien'); }
const seul = { ...jourVide(), aprem: plein }, deux = { matin: avec, aprem: plein };
t(coderJour({ ...jourVide(), matin: plein }) === `m=${coder(plein)}` && coderJour(seul) === `a=${coder(plein)}`, 'lien : matin seul, ou après-midi seul');
t(eq(decoderJour(coderJour(deux), IDS), deux) && eq(decoderJour(coderJour(seul), IDS), seul), 'lien : matin et après-midi retrouvés, chacun à sa place');
t(eq(nettoyerJour(plein, IDS), { matin: plein, aprem: vide() }) && eq(nettoyerJour(deux, IDS), deux) && eq(nettoyerJour(null, IDS), jourVide()), 'ancien menu enregistré : devient celui du matin');
const papier = readFileSync(new URL('../public/js/papier.js', import.meta.url), 'utf8'), sans = new Function(`${papier.match(/export const (sansCahier = [\s\S]*?, ''\);)/)[1].replace(/^/, 'const ')} return sansCahier;`)();
for (const [x, y] of [['Puis réponds dans ton cahier.', 'Puis réponds.'], ['Réponds dans ton cahier, en établissant', 'Réponds, en établissant'], ['Question à rédiger dans ton cahier : raconte', 'Question à rédiger : raconte'], ['Dans ton cahier, rédige un texte.', 'Rédige un texte.'], ['Texte des cahiers de doléances', 'Texte des cahiers de doléances'], ['Trace sur les carreaux de ton cahier.', 'Trace sur les carreaux de ton cahier.']]) t(sans(x) === y, `Seyès : « ${x} »`);
const src = Object.fromEntries(readdirSync(new URL('../public/js/', import.meta.url)).map((f) => [f, readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')]));
const tout = Object.values(src).join('\n');
t(!/postMessage\([^;]*['"]\*['"]/.test(tout), 'aucun postMessage vers *');
t(!/sessionStorage|document\.cookie/.test(tout) && Object.entries(src).every(([f, x]) => f === 'memoire.js' || !/indexedDB/.test(x)), 'ni sessionStorage, ni cookie ; base locale seulement pour la clé de memoire.js');
t(/generateKey\(\{ name: 'AES-GCM', length: 256 \}, false,/.test(src['memoire.js']) && !/localStorage|exportKey|postMessage|fetch/.test(src['memoire.js']), 'mot de passe retenu : clé que personne ne peut lire');
t((tout.match(/localStorage\.setItem/g) || []).length === 1 && [...tout.matchAll(/ecrire\((.*?),/g)].every((m) => /^'menu'|^'classe'|^'trousseau'|^'lignes'|^'memoire'|^'missions-niveaux'|^'missions-cours'|^`chap:|^`catalogue:|^k$|^k,/.test(m[1])), 'localStorage : menu, niveaux de la classe, catalogue, chapitres trousseau et mots de passe chiffrés seulement');
t(!/['"]correction|consigne:/i.test(src['papier.js']) && !/corr/.test(src['papier.js']), 'le PDF ne connaît pas les corrections');
for (const a of APPLIS) t(contraste(a.couleur, a.surcouleur) >= 4.5 && contraste(a.encre, a.pastel) >= 4.5, `couleurs lisibles : ${a.nom}`);
// Plusieurs leçons
{ const L = [{ a: 'emc', c: '1' }, { a: 'edl', c: '2' }, { a: 'edl', c: '1' }, { a: 'emc', g: 1, c: '1' }, { a: 'edl@cm1', c: '2' }], N = nettoyer({ l: [...L, L[0], { ...L[3] }], m: [{ a: 'edl', c: '1', n: '1' }, { a: 'edl', c: '1', n: '2' }] }, idAppli);
  t(N.l.length === 5 && N.m.length === 1, 'leçons : autant qu’on veut, jamais deux fois la même au même endroit ; un seul modelage');
  t(eq(N.l.map((i) => i.a + i.c + (i.g ?? '')), ['emc1', 'edl2', 'edl1', 'emc11', 'edl@cm12']) && eq(decoder(coder(N), idAppli), N), 'leçons : ordre gardé, menu → lien → menu');
  t(eq(ecrans(N).filter((x) => x.type === 'apprendre').map((x) => x.i), N.l) && eq(pistes(N, ['cm1', 'cm2']).map((p) => [p.id, ecrans(p.menu).filter((x) => x.type === 'apprendre').length]), [['tous', 1], ['cm1', 1], ['cm2', 3]]), 'leçons : un écran chacune, dans l’ordre du menu');
  t(eq(decoder('l:histoire.03', idAppli), { ...vide(), l: [{ a: 'histoire', c: '03' }] }) && coder(decoder('l:histoire.03', idAppli)) === 'l:histoire.03', 'leçons : ancien lien compris et réécrit à l’identique'); }
// Test de positionnement
{ const { reglagesQcm } = await import('../public/js/menu.js'), r = reglagesQcm('3'), P = nettoyer({ e: [{ a: 'edl', c: '1', n: '3' }], p: [{ a: 'edl', c: '3', t: 'c', r }, { a: 'edl@cm1', c: '3', t: 'p', n: '31' }, { a: 'edl', c: '3', t: 'z' }], m: [{ a: 'edl', c: '1', n: '3' }] }, idAppli);
  t(P.p.length === 2 && eq(decoder(coder(P), idAppli), P) && !estVide({ ...vide(), p: P.p }), 'positionnement : menu → lien → menu');
  t(eq(ecrans(P).map((x) => [x.type, !!x.test]), [['cahier', false], ['classe', true], ['prof', true], ['modelage', false]]), 'positionnement : après le cahier, avant le modelage');
  const o = lireReglages(r); t(o && reglagesOk({ prefs: o.prefs, adresse: '' }) && o.prefs.classCfg.mode === 'qcm' && o.prefs.classeAct === 'qcm' && o.prefs.classeMode === 'qcm' && eq(o.prefs.classeQcm.ids, ['3']), 'positionnement : le QCM du chapitre');
  t(eq(protegees(P), ['edl', 'edl@cm1']) && eq(protegees(P, 'p'), ['edl@cm1']) && !coder(vide()).includes('p:'), 'positionnement : mot de passe pour l’exercice seulement'); }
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
const { proposer, LETTRES } = await import('../public/js/lignes.js'), q = (...l) => l.map((t) => (typeof t === 'string' ? { t } : t));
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
// L'élève plus jeune écrit plus gros : jamais moins de lignes
{ const { NIVEAUX } = await import('../public/js/niveaux.js'), x = { appli: 'edl', consigne: 'Recopie les phrases.', questions: q('Le petit chat noir dort sur le vieux fauteuil du salon.', 'Les enfants jouent dans la cour.') }, l = NIVEAUX.map((niveau) => proposer({ ...x, niveau }));
  t(eq(Object.keys(LETTRES), NIVEAUX) && l.every((v, k) => !k || v <= l[k - 1]) && l[0] > l[4] && l[4] === proposer(x), `lignes selon le niveau ${l}`); }
// Missions : dans le menu et le lien, des identifiants seulement
{ const M = [{ v: 'cm2', i: 'edl-04', n: [1, 2, 3], s: 1, k: ['edl', '04'] }, { v: 'cm2', i: 'podcast', n: [2], s: 3, c: '02' }, { v: 'cm1', i: 'jeu', n: [1, 3], s: 2, g: 1, d: 1 }], N = nettoyer({ t: M }, idAppli), av = nettoyer({ e: [{ a: 'edl', c: '1', n: '3' }] }, idAppli);
  t(eq(N.t, M) && eq(decoder(coder(N), idAppli), N) && coder(N) === 't:cm2.edl-04.1-2-3.1...edl~04,cm2.podcast.2.3.02,cm1-tous.jeu.1-3.2..1' && eq(decoderJour(coderJour({ matin: vide(), aprem: N }), idAppli).aprem, N), `missions : menu → lien → menu ${coder(N)}`);
  t(eq(decoder('t:cm2.edl-04.1-2-3.1', idAppli).t, [{ v: 'cm2', i: 'edl-04', n: [1, 2, 3], s: 1 }]), 'lien de mission tout simple');
  t(!('t' in av) && !('t' in vide()) && !('t' in nettoyer({ t: [] }, idAppli)) && coder(av) === 'e:edl.1.3' && estVide(vide()) && !estVide(N), 'sans mission : le menu et le lien d’avant, à la lettre');
  t(eq(nettoyer({ t: [{ ...M[0], titre: 'Titre', phrase: 'Texte', mdp: 'x', n: [3, 1, 1, 7], s: 9 }, M[0], { ...M[0], g: 1 }] }, idAppli).t, [{ v: 'cm2', i: 'edl-04', n: [1, 3], s: 1, k: ['edl', '04'] }, { v: 'cm2', i: 'edl-04', n: [1, 2, 3], s: 1, g: 1, k: ['edl', '04'] }]), 'missions : ni titre ni phrase, ni doublon');
  t(!('t' in nettoyer({ t: [null, 3, {}, { v: 'cm2', i: '<b>', n: [1] }, { v: '6e', i: 'jeu', n: [1] }, { v: 'cm2', i: 'jeu', n: [] }, { v: 'cm2', i: 'jeu', n: '1' }, { v: 'cm2', i: 'jeu', n: [4] }] }, idAppli)) && !('t' in decoder('t:,.,cm2,cm2.jeu,cm2.jeu.9.1,__proto__.x.1.1', idAppli)) && nettoyer({ t: Array.from({ length: 30 }, (_, k) => ({ v: 'cm2', i: `m${k}`, n: [1] })) }, idAppli).t.length === MAX_MISSIONS, 'missions abîmées ignorées');
  t(eq(protegees(N), ['*cm2', '*cm1']) && eq(protegees(N, 'emx'), []) && eq([...niveauxDe({ matin: N, aprem: vide() })].sort(), ['cm1', 'cm2']) && eq(ecrans(nettoyer({ ...av, t: M }, idAppli)).map((x) => x.type), ['cahier', 'mission', 'mission', 'mission']) && eq(pistes(N, ['cm1', 'cm2']).map((x) => [x.id, x.menu.t.map((i) => i.i)]), [['tous', ['jeu']], ['cm2', ['edl-04', 'podcast']]]) && eq(ecrans(av).map((x) => x.type), ['cahier']), 'missions : un écran chacune, à la fin ; le module à ouvrir, une fois par niveau de classe');
  const avec = (u) => { const c = structuredClone(CAT); if (u !== undefined) c.niveaux[1].missions = u; return c; };
  t(recevoir(SITES[0], avec('cm2/missions/')) && moduleDe('cm2').url === `${SITES[0].url}cm2/missions/` && serrureDe(moduleDe('cm2')) === 'site-cycle3' && appliDe('*cm2') === moduleDe('cm2') && !moduleDe('cm1') && APPLIS.length === 18 && !APPLIS.some((a) => a.missions) && !matieresDe('cm2').some((m) => m.applis.some((a) => a.missions)), 'module Missions : même mot de passe que le site, jamais parmi les applis');
  for (const u of [undefined, null, '', 'https://x.fr/a/', '//x.fr/a/', '../a/b/', 'cm2/missions', 3, {}, ['cm2/missions/']]) t(recevoir(SITES[0], avec(u)) && !moduleDe('cm2') && APPLIS.length === 18 && !appliDe('*cm2').url, `sans missions, le reste marche : ${JSON.stringify(u)}`);
  const m = { id: 'edl-04', titre: 'T', type: 'rediger', chapitre: ['edl', '04'], avec: ['orthographe'], auChoix: null, niveaux: Array.from({ length: 3 }, () => ({ phrase: 'P', seances: 2, notions: [['edl', '04'], ['histoire', '*']] })) };
  t(missionsOk([m, { ...m, id: 'jeu', chapitre: null, auChoix: 'histoire' }]) && ![null, {}, [m, m], [{ ...m, id: 'A b' }], [{ ...m, titre: 3 }], [{ ...m, chapitre: ['edl', '*'] }], [{ ...m, chapitre: undefined }], [{ ...m, niveaux: m.niveaux.slice(1) }], [{ ...m, niveaux: [...m.niveaux.slice(1), { phrase: 'P', seances: 9, notions: [] }] }], [{ ...m, avec: ['<b>'] }]].some(missionsOk) && adresseMissions({ missions: 'cm2/missions/' }) === 'cm2/missions/', 'liste des missions : forme contrôlée');
  t(eq(seanceOk({ seance: 2, niveaux: [3, 1, 9], autre: 1 }), { seance: 2, niveaux: [1, 3] }) && ![{}, { seance: 2 }, { seance: 4, niveaux: [1] }, { seance: '2', niveaux: [1] }, { seance: 1, niveaux: [] }, { seance: 1, niveaux: 'x' }].some(seanceOk), 'changement de séance au tableau : forme contrôlée'); }
// Missions en cours
{ const a = { v: 'cm2', i: 'edl-04', n: [1, 2], s: 1, d: 0, k: ['edl', '04'] }, de = (i, v = 'cm2') => ({ v, i, n: [1], s: 1 }), L1 = noterCours([], a, 3, '2026-12-29');
  t(eq(L1, [{ ...a, nb: 3, debut: '2026-12-29', vu: '2026-12-29' }]) && eq(suiteCours(L1[0], '2026-12-29'), { seance: 1, finie: false }) && eq(suiteCours(L1[0], '2026-12-31'), { seance: 2, finie: false }), 'mardi séance 1, jeudi séance 2');
  const L2 = noterCours(L1, { ...a, s: 3 }, 3, '2026-12-31'); t(L2.length === 1 && L2[0].debut === '2026-12-29' && L2[0].vu === '2026-12-31' && eq(suiteCours(L2[0], '2027-01-05'), { seance: 3, finie: true }) && !suiteCours(L2[0], '2026-12-31').finie, 'la même mission garde son début ; finie après la dernière séance');
  let L = []; for (const i of ['a', 'b', 'c', 'd']) L = noterCours(L, de(i), 2, '2026-12-29'); L = noterCours(L, de('a', 'cm1'), 2, '2026-12-29'); t(eq(L.map((x) => x.v + x.i), ['cm1a', 'cm2d', 'cm2c', 'cm2b']), 'les trois dernières, par niveau de classe');
  t(eq(nettoyerCours([null, 3, a, { ...a, debut: 'hier', vu: '2026-12-29' }, { ...L1[0], titre: 'T', phrase: 'P', nb: 9 }, L1[0]]), L1) && eq(nettoyerCours('x'), []) && eq(nettoyerCours({}), []), 'liste abîmée : remise en forme, sans titre ni phrase');
  const M = nettoyer({ e: [{ a: 'edl', c: '1', n: '3' }], t: [de('z'), a] }, idAppli); t(reprendre(M, L1[0], 2) && eq(M.t, [de('z'), { ...a, s: 2 }]) && auMenu(M, a, 2) && !auMenu(M, a, 1) && eq(nettoyer(M, idAppli), M), 'reprendre : à la place de la même, mêmes niveaux, même document');
  const V = vide(); t(reprendre(V, L1[0], 2) && V.t.length === 1 && !('debut' in V.t[0]) && !reprendre({ ...vide(), t: Array.from({ length: MAX_MISSIONS }, (_, k) => de(`m${k}`)) }, L1[0], 2), 'reprendre dans un menu vide, ou plein'); }
// Classe à cheval sur deux sites
{ const S2 = { id: 'cycle2', url: 'https://cycle2.essai.invalid/' }, C2 = structuredClone(CAT); C2.site = 'cycle2'; C2.nom = 'Cycle 2'; C2.niveaux = [{ ...structuredClone(CAT.niveaux[0]), id: 'ce2', nom: 'CE2' }, { ...structuredClone(CAT.niveaux[0]), id: 'cm2', nom: 'Faux CM2' }]; SITES.push(S2);
  const av = appliDe('edl').url; t(recevoir(S2, C2) && appliDe('edl').url === av && nomNiveau('cm2') !== 'Faux CM2', 'deux sites : un niveau n’appartient qu’au premier qui le publie');
  const ce2 = APPLIS.filter((a) => a.niveau === 'ce2'); t(ce2.length > 0 && ce2.every((a) => a.url.startsWith(S2.url) && serrureDe(a) === 'site-cycle2') && APPLIS.filter((a) => a.niveau !== 'ce2').every((a) => a.url.startsWith(SITES[0].url) && serrureDe(a) === 'site-cycle3'), 'deux sites : chacun son adresse et son mot de passe'); SITES.pop(); recevoir(SITES[0], CAT); }
// Le menu des missions et l'écran projeté ne partagent aucun nom de classe en « m… » : l'un changerait l'allure de l'autre
{ const { readFile } = await import('node:fs/promises'), noms = async (f) => new Set([...(await readFile(new URL(`../public/js/${f}`, import.meta.url), 'utf8')).matchAll(/class="([^"$]*)/g)].flatMap((m) => m[1].split(/\s+/)).filter((c) => /^m[a-z]{2,}$/.test(c))), A = await noms('missions.js'), B = await noms('projection.js');
  t(A.size > 5 && B.size > 3 && ![...A].some((c) => B.has(c)), `noms de classes communs : ${[...A].filter((c) => B.has(c))}`); }
if (SITES.some((s) => s.url.endsWith('.invalid/'))) console.log('ℹ Adresse du site unique provisoire : à remplacer dans public/js/sites.js avant la mise en ligne.');
console.log(`${ko ? '' : '✓ '}${ok} contrôles, ${ko} échec(s).`); process.exit(ko ? 1 : 0);
