// Dans ma classe ! — composer le menu du jour, le projeter, l'imprimer, le partager.
import { SITES } from './sites.js';
import { APPLIS, appliDe, teinte, recevoir, charger, serrureDe, nomSerrure, matieresDe, niveauxOuverts, nomNiveau, couleurNiveau, moduleDe, modules } from './catalogue.js';
import { NIVEAUX, idAppli, classeOk, niveauDe, baseDe, cleAppli } from './niveaux.js';
import { MAX, MAX_TACHES, reglagesQcm, texteTache, lireForme, tache, vide, codeActuel, MOMENTS, nettoyerJour, coderJour, decoderJour, estVide, niveauxDe, lieuDe, lieuMission, MAX_MISSIONS, nettoyerCours, noterCours, suiteCours, reprendre, ensemble, protegees, ecrireReglages, lireReglages } from './menu.js';
import { Cadre, actualiser, estOuvert, exercicesDe, exercice, feuilles, deverrouiller, refermer, verrouillerTout } from './pont.js';
import { chapitresOk, reglagesOk, esc } from './valide.js';
import * as T from './trousseau.js';
import * as M from './memoire.js';
import { pourExercice, MAXI } from './lignes.js';
import { projeter } from './projection.js';
import { outilsTache, styleTache } from './taches.js';
import { choisirMission, carteMission, coursHtml, missionDe, nbSeances } from './missions.js';
import { preparer, preparerMissions, imprimer } from './papier.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');

// ───── Mémoire du navigateur : le menu (identifiants), le dernier catalogue de chaque site et la liste publique des chapitres. Jamais d'exercice.
// Seul cas où des mots de passe y sont : le trousseau, chiffré (trousseau.js), et seulement si l'enseignante l'a créé.
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(`dans-ma-classe:${k}`)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(`dans-ma-classe:${k}`, JSON.stringify(v)); } catch { /* navigation privée */ } };
let jour = nettoyerJour(lire('menu', null), idAppli);
ecrire('menu', jour); // anciens codes de chapitres convertis une fois pour toutes
let deTache = null; const formeTache = { couleur: 'bleu', souligne: false, saute: false }; // la tâche en train d'être modifiée, et la présentation choisie
let menu = jour.matin; // la demi-journée en cours de réglage
let classe = classeOk(lire('classe', null)); // « Ma classe » : ses niveaux
/** Le niveau d'un élément, écrit seulement quand il y a un doute possible. */
const marque = (i) => (i.g && classe.length > 1 ? 'Toute la classe' : classe.length > 1 || niveauDe(i.a) !== classe[0] ? nomNiveau(niveauDe(i.a)) : '');
/** Les chapitres déjà vus, pour les applis qui n'ont pas encore répondu aujourd'hui. */
function souvenirs() { for (const a of APPLIS) { if (a.chapitres) continue; const c = lire(`chap:${a.id}`, null); if (chapitresOk(c?.chapitres)) Object.assign(a, { chapitres: c.chapitres.map(([id, t]) => [codeActuel(a.id, id), t]), pont: c.pont === true, protege: c.protege === true, projection: c.projection === true, reelle: c.reelle === true, reglable: c.reglable === true }); } }
for (const s of SITES) recevoir(s, lire(`catalogue:${s.id}`, null)); // les jours de mauvaise connexion : le dernier catalogue reçu
souvenirs();

const SECTIONS = {
  e: { titre: 'Évaluations', aide: 'Autant d’exercices que vous voulez : à imprimer, et à noter dans le cahier.', bouton: 'Ajouter des évaluations' },
  p: { titre: 'Test de positionnement', aide: 'Avant de commencer un chapitre : un QCM, puis un exercice du manuel.', bouton: 'Composer le test' },
  m: { titre: 'Modelage', aide: 'Un exercice à côté d’une page de cahier, pour montrer comment faire.', bouton: 'Choisir l’exercice' },
  l: { titre: 'Leçons', aide: 'Autant que vous voulez : le mode Apprendre complet, ouvert sur le chapitre.', bouton: 'Ajouter des leçons' },
  x: { titre: 'Entraînements', aide: 'Autant que vous voulez : « En classe » sur l’ardoise, ou un exercice de l’espace enseignant.', bouton: 'Ajouter des entraînements' },
};
// Deux idées différentes :
const plusieursDe = (s) => MAX[s] > 1; // on peut en mettre plusieurs au même endroit
const chacunLeSien = (s) => s !== 'm' && s !== 'l'; // « Ensemble » = même chapitre, mais le contenu de chaque niveau. Modelage et leçons : un même contenu sert à toute la classe.
// Plusieurs niveaux : ce que veut dire « ensemble » (1) ou « chacun son rythme » (0). Pour les évaluations, le positionnement et les entraînements, ensemble = le même chapitre, avec les exercices de chaque niveau.
const RYTHMES = {
  e: ['Chaque niveau a son chapitre et ses exercices.', 'Le même chapitre pour tous ; chaque niveau a ses propres exercices.'],
  p: ['Chaque niveau a son test, sur son chapitre.', 'Le même chapitre pour tous ; chaque niveau a son QCM et ses exercices.'],
  m: ['Chaque niveau a son modelage, à son moment.', 'Toute la classe en même temps : un exercice pour tous, ou un par niveau.'],
  l: ['Chaque niveau a ses leçons, à son moment.', 'Toute la classe en même temps : des leçons pour tous, et d’autres par niveau.'],
  x: ['Chaque niveau s’entraîne sur son chapitre, à son rythme.', 'Le même chapitre pour tous ; chaque niveau a ses propres entraînements.'],
};
const chapitre = (i) => appliDe(i.a).chapitres?.find(([id]) => id === i.c)?.[1] ?? `chapitre ${i.c}`;
const titreNu = (i) => `${appliDe(i.a).nom} · ${chapitre(i)}${i.n ? ` · n° ${i.n}` : ''}`; // dans la colonne d'un niveau, inutile de le répéter
const titre = (i) => `${marque(i) ? `${marque(i)} · ` : ''}${appliDe(i.a).nom} · ${chapitre(i)}${i.n ? ` · n° ${i.n}` : ''}`;
const DEMIS = { matin: { nom: 'Matin', du: 'du matin', ico: '☀️', x: '' }, aprem: { nom: 'Après-midi', du: 'de l’après-midi', ico: '🌤️', x: '-a' } }; // x : fin des identifiants de la page
const change = () => { ecrire('menu', jour); dessiner(); };
let tt = 0;
function annonce(t) { const z = $('#toast'); z.textContent = t; z.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => z.classList.remove('on'), 5000); }

// ───── Page de composition
app.innerHTML = `<header class="tete"><img src="assets/logo.png" alt="" width="168" height="168"><div><h1>Dans ma classe !</h1><p>Je compose le menu du jour, je le projette, j’imprime les évaluations.</p></div></header>
  <div class="commun"><div id="maclasse" role="group" aria-label="Ma classe : un ou plusieurs niveaux" hidden></div><button type="button" class="btn" id="lien">🔗 Copier le lien</button><span class="note" id="quoilien"></span><div id="cles"></div><input class="champ" id="lienvu" readonly hidden aria-label="Lien des menus"></div>
  <section id="cours" aria-labelledby="h-cours" hidden></section>
  ${Object.entries(DEMIS).map(([d, { nom, du, ico, x }]) => `<section class="demi" data-demi="${d}" aria-labelledby="h-${d}"><h2 id="h-${d}"><span aria-hidden="true">${ico}</span> ${nom}</h2>
  <div class="page"><div class="cols"><div class="entetes" aria-hidden="true" hidden></div>${Object.entries(SECTIONS).map(([s, t], k) => `<section class="bloc" data-sec="${s}" aria-labelledby="h-${s}${x}"><h3 id="h-${s}${x}"><span class="num" aria-hidden="true">${k + 1}</span> ${t.titre}</h3><div class="rythme" role="group" aria-label="${t.titre} : rythme des niveaux" hidden></div><p class="note">${t.aide}</p><ol class="items"></ol><button type="button" class="btn clair ajout">+ ${t.bouton}</button>${s === 'e' ? '<div class="libre1"></div>' : ''}<div class="multi" hidden></div></section>`).join('')}<section class="bloc missions" data-mis="${d}" aria-labelledby="h-t${x}" hidden></section></div>
  <aside class="lance" aria-label="Lancer le menu ${du}"><h3>Menu ${du}</h3><p id="resume${x}"></p>
    <button type="button" class="btn grand" id="projeter${x}">▶ Projeter au tableau</button>
    <button type="button" class="btn clair" id="pdf${x}">🖨 PDF des évaluations</button><div class="pdfs" id="pdfs${x}" role="group" aria-label="PDF des évaluations, un par niveau" hidden></div><label class="case"><input type="checkbox" id="lignes${x}"> Ajouter un espace Seyès pour écrire après chaque exercice</label>
    <div class="pdfs" id="feuilles${x}" role="group" aria-label="Feuilles de mission" hidden></div>
    <button type="button" class="lien" id="vider${x}">Vider le menu ${du}</button></aside></div></section>`).join('')}
  <footer class="pied">Le lien contient des numéros et les tâches que vous écrivez : ni exercice, ni mot de passe.</footer>
  <dialog id="choix" aria-labelledby="choixt"></dialog><dialog id="serrure" aria-labelledby="serrt"></dialog><dialog id="reglage" aria-labelledby="regt"></dialog>`;

/** Applis à déverrouiller pour ce menu (celles que le catalogue connaît). */
const aOuvrir = (m, s) => protegees(m, s).filter((id) => appliDe(id).url);
const choisirDemi = (d) => { menu = jour[d]; };
/** Les évaluations d'un niveau : les siennes, et celles données à toute la classe. */
const evalsDe = (menu, v) => (v ? menu.e.filter((i) => [v, 'tous'].includes(lieuDe(i))) : menu.e);
/** Un PDF par niveau, dès que la classe ou le menu en a plusieurs. */
function niveauxPdf(menu) {
  const l = NIVEAUX.filter((v) => menu.e.some((i) => lieuDe(i) === v) || (classe.includes(v) && menu.e.some((i) => i.g)));
  return classe.length > 1 || l.length > 1 || (l.length && l[0] !== classe[0]) ? l : [];
}
let pdfEnCours = false;
/** Les feuilles de mission : un seul bouton ; à plusieurs niveaux de classe, un par niveau, et un pour toute la classe. */
function boutonsFeuilles(menu, fin) {
  const T = menu.t ?? [], Z = $(`#feuilles${fin}`), l = ['tous', ...NIVEAUX].reverse().filter((v) => T.some((i) => lieuMission(i) === v)).sort((a, b) => (a === 'tous') - (b === 'tous') || NIVEAUX.indexOf(a) - NIVEAUX.indexOf(b)), plusieurs = classe.length > 1 || l.length > 1;
  Z.hidden = !T.length; const no = pdfEnCours ? 'disabled' : '';
  const h = !T.length ? '' : plusieurs ? `<p>🖨 Feuilles de mission</p>${l.map((v) => `<button type="button" class="btn clair" data-v="${v}" style="--n:${v === 'tous' ? 'var(--nuit)' : couleurNiveau(v)}" aria-label="Feuilles de mission, ${esc(v === 'tous' ? 'toute la classe' : nomNiveau(v))}" ${no}>${esc(v === 'tous' ? 'Toute la classe' : nomNiveau(v))}</button>`).join('')}` : `<button type="button" class="btn clair" data-v="" ${no}>🖨 Feuilles de mission</button>`;
  if (Z.innerHTML !== h) { const f = Z.contains(document.activeElement) ? document.activeElement.dataset.v : null; Z.innerHTML = h; if (f !== null) $(`[data-v="${f}"]`, Z)?.focus({ preventScroll: true }); }
}
const aujourdhui = () => new Date().toLocaleDateString('fr-CA'); // « 2026-12-29 », à l'heure de l'ordinateur
/** Missions en cours : la liste de cet ordinateur, pour les niveaux de la classe. */
function dessinerCours() {
  const z = $('#cours'), T = nettoyerCours(lire('missions-cours', [])), L = T.filter((x) => classe.includes(x.v)), j = aujourdhui(); z.hidden = !L.length;
  z.innerHTML = L.length ? coursHtml(L, jour, j, (i) => (classe.length > 1 ? (i.g ? 'var(--nuit)' : couleurNiveau(i.v)) : '')) : '';
  $$('[data-re]', z).forEach((b) => { b.onclick = () => {
    const x = L[Number(b.dataset.re)], d = b.dataset.d, { seance } = suiteCours(x, aujourdhui());
    if (!reprendre(jour[d], x, seance)) { annonce('Cette partie a déjà toutes ses missions : retirez-en une d’abord.'); return; }
    change(); annonce(`Séance ${seance} au menu ${DEMIS[d].du}.`); $(`#projeter${DEMIS[d].x}`).focus({ preventScroll: true });
  }; });
  $$('[data-te]', z).forEach((b) => { b.onclick = () => {
    const x = L[Number(b.dataset.te)], av = T; ecrire('missions-cours', T.filter((y) => y !== x)); dessinerCours();
    const t = $('#toast'); annonce(''); t.innerHTML = 'Mission retirée de la liste. <button type="button">Annuler</button>'; $('button', t).onclick = () => { ecrire('missions-cours', av); dessinerCours(); t.classList.remove('on'); };
    ($('button:not(:disabled)', z) ?? $('#lien')).focus({ preventScroll: true });
  }; });
}
function dessiner() { dessinerCours(); Object.keys(DEMIS).forEach(dessinerDemi); dessinerCommun(); }
/** La partie « Missions » : facultative, et absente tant qu'aucun niveau de la classe n'a de missions en ligne. */
function dessinerMissions(d) {
  const { x: fin } = DEMIS[d], z = $(`[data-mis="${d}"]`), L = jour[d].t ?? [], niv = classe.filter(moduleDe);
  z.hidden = !L.length && !niv.length; if (z.hidden) { z.innerHTML = ''; return; }
  const voisins = (k) => L.map((_, j) => j).filter((j) => lieuMission(L[j]) === lieuMission(L[k])), marque = (i) => (classe.length > 1 || i.v !== classe[0] ? (i.g ? 'var(--nuit)' : couleurNiveau(i.v)) : '');
  const cartes = (ok, sans) => `<ol class="items">${L.map((i, k) => (ok(i) ? carteMission(i, k, { V: voisins(k), marque: sans ? '' : marque(i), classe: classe.includes(i.v) }) : '')).join('')}</ol>`, place = (v) => L.filter((i) => lieuMission(i) === v).length < MAX_MISSIONS;
  const h = `<h3 id="h-t${fin}"><span class="num" aria-hidden="true">6</span> Missions</h3><p class="note">Facultatif : une tâche complexe, en équipe, sur deux ou trois séances.</p>${classe.length > 1 ? `<div class="multi">
    <div class="colonnes">${classe.map((v) => `<div class="colonne" data-n="${v}"><h4><span class="niv" style="--n:${couleurNiveau(v)}">${esc(nomNiveau(v))}</span></h4>${cartes((i) => lieuMission(i) === v, true)}${!moduleDe(v) ? `<p class="note">Pas encore de missions en ${esc(nomNiveau(v))}.</p>` : place(v) ? `<button type="button" class="btn clair" data-v="${v}" style="border-color:${couleurNiveau(v)}" aria-label="Ajouter une mission, ${esc(nomNiveau(v))}">+ Ajouter une mission</button>` : ''}</div>`).join('')}</div>
    <div class="mtous"><b>Pour toute la classe</b>${cartes((i) => i.g, true)}${niv.length && place('tous') ? '<button type="button" class="btn clair" data-v="tous">+ Une mission pour toute la classe</button>' : ''}</div>${L.some((i) => !i.g && !classe.includes(i.v)) ? cartes((i) => !i.g && !classe.includes(i.v)) : ''}</div>` : `${cartes(() => true)}
    <div class="actions">${niv.filter(place).map((v) => `<button type="button" class="btn clair" data-v="${v}">+ Ajouter une mission</button>`).join('')}</div>`}`;
  if (z.contenu === h) return; z.contenu = h; z.innerHTML = h;
  const ouvrir = (lieu, k = -1) => {
    const commun = lieu === 'tous', v = k >= 0 ? L[k].v : commun ? niv.at(-1) : lieu; // pour toute la classe : on commence par le niveau le plus grand qui a des missions
    choisir.paint = choisirMission({ d: $('#choix'), parmi: commun ? niv : null, titre: `${k < 0 ? 'Choisir une mission' : 'Changer la mission'} · ${commun ? 'toute la classe' : nomNiveau(v)} · ${DEMIS[d].nom.toLowerCase()}`, jour, v, i: L[k] ?? null, derniers: (lire('missions-niveaux', null) ?? [1, 2, 3]).filter((n) => [1, 2, 3].includes(n)), formulaire, mot: k < 0 ? `Mettre au menu ${DEMIS[d].du}` : 'Enregistrer',
      valider: (m) => {
        const T = jour[d].t ??= [], j = k < 0 ? T.findIndex((x) => x.i === m.i && x.v === m.v && lieuMission(x) === lieuMission(m)) : k;
        if (j < 0) T.push(m); else { T[j] = m; jour[d].t = T.filter((x, n) => n === j || x.i !== m.i || x.v !== m.v || lieuMission(x) !== lieuMission(m)); }
        ecrire('missions-niveaux', m.n); change(); $(`[data-mis="${d}"] [data-v="${lieu}"]`)?.focus();
      } });
  };
  $$('[data-v]', z).forEach((b) => { b.onclick = () => ouvrir(b.dataset.v); });
  $$('[data-q]', z).forEach((b) => { b.onclick = () => ouvrir(lieuMission(L[Number(b.dataset.q)]), Number(b.dataset.q)); });
  $$('[data-m]', z).forEach((b) => { b.onclick = () => { const k = Number(b.dataset.k), V = voisins(k), v = V[V.indexOf(k) + Number(b.dataset.m)]; [L[k], L[v]] = [L[v], L[k]]; change(); $(`[data-m="${b.dataset.m}"][data-k="${v}"]:not(:disabled), [data-m]:not(:disabled)`, z)?.focus(); }; });
  $$('[data-x]', z).forEach((b) => { b.onclick = () => { L.splice(Number(b.dataset.x), 1); if (!L.length) delete jour[d].t; change(); $('[data-v]', z)?.focus(); }; });
}
function dessinerDemi(d) {
  dessinerMissions(d);
  const menu = jour[d], { x: fin } = DEMIS[d], D = $(`[data-demi="${d}"]`), ici = () => { choisirDemi(d); }, plusieurs = classe.length > 1;
  D.style.setProperty('--nb', classe.length); $('.cols', D).classList.toggle('plusieurs', plusieurs);
  $('.entetes', D).hidden = !plusieurs; $('.entetes', D).innerHTML = (plusieurs ? classe : []).map((n) => `<span class="niv" style="--n:${couleurNiveau(n)}">${esc(nomNiveau(n))}</span>`).join('');
  for (const s of Object.keys(SECTIONS)) {
    const z = $(`[data-sec="${s}"]`, D), l = menu[s];
    /** Les éléments entre lesquels celui-ci peut monter ou descendre : ceux de sa colonne. */
    const voisins = (k) => l.map((_, j) => j).filter((j) => !plusieurs || lieuDe(l[j]) === lieuDe(l[k]));
    const carte = (k, nu = false) => {
      const i = l[k], V = voisins(k), a = appliDe(i.a), perdu = (!a.url && APPLIS.length) || (a.etat === 'pret' && !a.chapitres.some(([id]) => id === i.c)) || (i.n && estOuvert(i.a) && !exercicesDe(i.a).some((e) => e.n === i.n));
      return `<li style="${teinte(a)}"><img src="${esc(a.logo)}" alt=""><span class="quoi"><b>${!nu && marque(i) ? `<span class="niv" style="--n:${i.g ? 'var(--nuit)' : couleurNiveau(a.niveau)}">${esc(marque(i))}</span>` : ''}${esc(a.nom)}${i.n ? ` <span class="no">${esc(i.n)}</span>` : ''}</b><small>${esc(chapitre(i))}${s === 'x' ? ` · ${i.t === 'c' ? 'En classe' : 'Espace enseignant'}` : s === 'p' ? ` · ${i.t === 'c' ? 'QCM' : 'Exercice du manuel'}` : ''}</small>${i.r ? `<small class="regl">${esc(lireReglages(i.r)?.resume || 'Réglages choisis')}</small>` : ''}${perdu ? '<small class="perdu">Introuvable dans l’appli : à remplacer.</small>' : ''}</span>
        <span class="ordre">${i.t === 'c' && a.reglable ? `<button type="button" data-g="${k}" aria-label="Régler ${esc(titre(i))}" title="Activité, niveaux, durée…">⚙</button>` : ''}${plusieursDe(s) ? `<button type="button" data-m="-1" data-k="${k}" ${V[0] !== k ? '' : 'disabled'} aria-label="Monter ${esc(titre(i))}">↑</button><button type="button" data-m="1" data-k="${k}" ${V.at(-1) !== k ? '' : 'disabled'} aria-label="Descendre ${esc(titre(i))}">↓</button>` : ''}<button type="button" data-x="${k}" aria-label="Retirer ${esc(titre(i))}">✕</button></span></li>`;
    };
    // Tâches écrites par l'enseignante, seulement dans la partie Évaluations : elles iront dans le cahier du jour.
    const N = s === 'e' ? menu.n ?? [] : [], saisie = $$('.tachelibre', z).map((f) => [f.dataset.v, $('input', f).value, document.activeElement === $('input', f)]);
    const libre = (k, nu = false) => `<li class="libre"><span class="quoi"><b>${!nu && (classe.length > 1 || N[k].v !== classe[0]) ? `<span class="niv" style="--n:${couleurNiveau(N[k].v)}">${esc(nomNiveau(N[k].v))}</span>` : ''}<span style="${styleTache(N[k])}">${esc(N[k].x)}</span></b><small>Écrit dans le cahier du jour${lireForme(N[k].f).saute ? ', après une ligne sautée' : ''}</small></span><span class="ordre">${classe.includes(N[k].v) ? `<button type="button" data-t="${k}" aria-label="Modifier ${esc(N[k].x)}" title="Modifier">✎</button>` : ''}<button type="button" data-y="${k}" aria-label="Retirer ${esc(N[k].x)}">✕</button></span></li>`;
    const formLibre = (v) => (s === 'e' && (deTache?.v === v && N.includes(deTache) || N.filter((t) => t.v === v).length < MAX_TACHES) ? `<form class="tache tachelibre" data-v="${v}"><input class="champ" maxlength="120" autocomplete="off" placeholder="Autre tâche : Dictée bilan…" aria-label="Autre tâche à écrire dans le cahier, ${esc(nomNiveau(v))}"><button class="btn clair">${deTache?.v === v && N.includes(deTache) ? 'Modifier' : 'Ajouter'}</button>${outilsTache(true)}</form>` : '');
    const deNiv = (v) => N.map((_, k) => k).filter((k) => N[k].v === v);
    const b = $('.ajout', z), M = $('.multi', z), Y = $('.rythme', z), tous = l.map((_, k) => k), uni = ensemble(menu, s, classe);
    $('.items', z).hidden = b.hidden = plusieurs; M.hidden = Y.hidden = !plusieurs; if (!plusieurs) M.innerHTML = Y.innerHTML = '';
    $('.note', z).textContent = plusieurs ? RYTHMES[s][Number(uni)] : SECTIONS[s].aide;
    $('.items', z).innerHTML = plusieurs ? '' : tous.map((k) => carte(k)).join('') + N.map((_, k) => libre(k)).join(''); if (s === 'e') $('.libre1', z).innerHTML = plusieurs ? '' : formLibre(classe[0]);
    b.textContent = !plusieursDe(s) && l.some((i) => lieuDe(i) === classe[0]) ? 'Changer' : `+ ${SECTIONS[s].bouton}`;
    if (plusieurs) {
      const lieu = (n) => tous.filter((k) => lieuDe(l[k]) === n), autres = tous.filter((k) => !['tous', ...classe].includes(lieuDe(l[k]))), horsN = N.map((_, k) => k).filter((k) => !classe.includes(N[k].v));
      Y.innerHTML = [[1, 'Ensemble'], [0, 'Chacun son rythme']].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${Number(uni) === v}">${t}</button>`).join('');
      $$('button', Y).forEach((x) => { x.onclick = () => { menu.k = { ...menu.k, [s]: Number(x.dataset.v) }; change(); $(`[data-v="${x.dataset.v}"]`, Y).focus(); }; });
      const court = (n) => (plusieursDe(s) ? '+ Ajouter' : lieu(n).length ? 'Changer' : SECTIONS[s].bouton);
      M.innerHTML = `${lieu('tous').length ? `<ol class="items communs">${lieu('tous').map((k) => carte(k)).join('')}</ol>` : ''}${uni ? `<button type="button" class="btn clair pourtous">${chacunLeSien(s) ? '+ Même chapitre pour tous les niveaux' : s === 'l' ? '+ Ajouter une leçon pour toute la classe' : lieu('tous').length ? 'Changer pour toute la classe' : `${SECTIONS[s].bouton} pour toute la classe`}</button>` : ''}
        <div class="colonnes">${classe.map((n) => `<div class="colonne" data-n="${n}"><h4><span class="niv" style="--n:${couleurNiveau(n)}">${esc(nomNiveau(n))}</span></h4><ol class="items">${lieu(n).map((k) => carte(k, true)).join('')}${deNiv(n).map((k) => libre(k, true)).join('')}</ol><button type="button" class="btn clair ajoutn" style="border-color:${couleurNiveau(n)}" aria-label="${esc(`${nomNiveau(n)}, ${SECTIONS[s].titre.toLowerCase()} : ${court(n).replace('+ ', '')}`)}">${court(n)}</button>${formLibre(n)}</div>`).join('')}</div>
        ${autres.length || horsN.length ? `<p class="note">D’un niveau qui n’est plus dans votre classe :</p><ol class="items autres">${autres.map((k) => carte(k)).join('')}${horsN.map((k) => libre(k)).join('')}</ol>` : ''}`;
      $$('.ajoutn', M).forEach((x) => { x.onclick = () => { ici(); choisir(s, { niveau: x.closest('[data-n]').dataset.n }); }; });
      if ($('.pourtous', M)) $('.pourtous', M).onclick = () => { ici(); if (chacunLeSien(s)) choisirEnsemble(s); else choisir(s, { commun: true }); };
    }
    $$('.tachelibre', z).forEach((f) => {
      const v = f.dataset.v, c = $('input', f), av = saisie.find(([w]) => w === v); if (av) { c.value = av[1]; if (av[2]) c.focus({ preventScroll: true }); } // une réponse d'appli redessine la page : ce qui est en train d'être tapé reste
      f.onsubmit = (e) => { e.preventDefault(); const x = texteTache(c.value); if (!x) return; if (deTache?.v === v && N.includes(deTache)) { menu.n[N.indexOf(deTache)] = tache(v, x, formeTache); deTache = null; formeTache.souligne = false; } else (menu.n ??= []).push(tache(v, x, formeTache)); formeTache.saute = false; c.value = ''; change(); $(`.tachelibre[data-v="${v}"] input`, z)?.focus(); };
      const vu = () => $$('.tachelibre').forEach((g) => { $$('.coul', g).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === formeTache.couleur))); $$('[data-f]', g).forEach((b) => b.setAttribute('aria-pressed', String(formeTache[b.dataset.f]))); });
      $$('.coul, [data-f]', f).forEach((b) => { b.onclick = () => {
        if (b.dataset.c) formeTache.couleur = b.dataset.c; else formeTache[b.dataset.f] = !formeTache[b.dataset.f];
        if (deTache?.v === v && N.includes(deTache)) { deTache = menu.n[N.indexOf(deTache)] = tache(v, deTache.x, formeTache); change(); } else vu(); // en modifiant, on voit tout de suite le résultat
        $(`.tachelibre[data-v="${v}"] input`, z).focus({ preventScroll: true });
      }; });
      c.onkeydown = (e) => { if (e.key === 'Escape' && deTache) { deTache = null; formeTache.souligne = formeTache.saute = false; c.value = ''; dessiner(); $(`.tachelibre[data-v="${v}"] input`, z)?.focus(); } };
      vu();
    });
    $$('[data-t]', z).forEach((x) => { x.onclick = () => { deTache = N[Number(x.dataset.t)]; Object.assign(formeTache, lireForme(deTache.f)); $$('.tachelibre input').forEach((i) => { i.value = ''; }); dessiner(); const c = $(`.tachelibre[data-v="${deTache.v}"] input`, z); c.value = deTache.x; c.focus(); }; });
    $$('[data-y]', z).forEach((x) => { x.onclick = () => { const v = N[Number(x.dataset.y)].v; menu.n.splice(Number(x.dataset.y), 1); if (!menu.n.length) delete menu.n; change(); $(`.tachelibre[data-v="${v}"] input, .tachelibre input`, z)?.focus(); }; });
    $$('[data-m]', z).forEach((x) => { x.onclick = () => { const k = Number(x.dataset.k), V = voisins(k), v = V[V.indexOf(k) + Number(x.dataset.m)]; [l[k], l[v]] = [l[v], l[k]]; change(); ($(`[data-m="${x.dataset.m}"][data-k="${v}"]:not(:disabled)`, z) ?? $('[data-m]:not(:disabled)', z))?.focus(); }; });
    $$('[data-g]', z).forEach((x) => { x.onclick = () => { ici(); const i = l[Number(x.dataset.g)]; regler(i, (r) => { if (r) i.r = r; else delete i.r; change(); }); }; });
    $$('[data-x]', z).forEach((x) => { x.onclick = () => { const n = x.closest('[data-n]')?.dataset.n; l.splice(Number(x.dataset.x), 1); change(); (n ? $(`[data-n="${n}"] .ajoutn`, z) : plusieurs ? $('.pourtous, .ajoutn', z) : b)?.focus(); }; });
  }
  const nt = menu.n?.length ?? 0, nm = menu.t?.length ?? 0, n = Object.keys(MAX).reduce((t, s) => t + menu[s].length, nt + nm), par = (v) => Object.keys(MAX).reduce((t, s) => t + menu[s].filter((i) => lieuDe(i) === v).length, (menu.n ?? []).filter((t) => t.v === v).length + (menu.t ?? []).filter((t) => lieuMission(t) === v).length);
  $(`#resume${fin}`).textContent = !n ? 'Encore vide. Commencez par la partie 1, ou par celle que vous voulez.' : plusieurs ? `${[...classe.map((v) => [nomNiveau(v), par(v)]), ['toute la classe', par('tous')]].filter(([, k]) => k).map(([t, k]) => `${t} : ${k}`).join(', ') || `${n} élément${n > 1 ? 's' : ''} d’autres niveaux`}.` : `${n} élément${n > 1 ? 's' : ''} : ${Object.keys(SECTIONS).filter((s) => menu[s].length).map((s) => `${menu[s].length} ${s === 'p' ? 'dans le test' : SECTIONS[s].titre.toLowerCase().replace(/s$/, menu[s].length > 1 ? 's' : '')}`).concat(nt ? [`${nt} tâche${nt > 1 ? 's' : ''}`] : [], nm ? [`${nm} mission${nm > 1 ? 's' : ''}`] : []).join(', ')}.`;
  $(`#projeter${fin}`).disabled = $(`#vider${fin}`).hidden = !n; $(`#pdf${fin}`).disabled = pdfEnCours || !menu.e.length;
  boutonsFeuilles(menu, fin);
  const V = niveauxPdf(menu), Z = $(`#pdfs${fin}`); $(`#pdf${fin}`).hidden = !(Z.hidden = !V.length); // un seul niveau : le même bouton qu'avant
  const h = V.length ? `<p>🖨 PDF des évaluations</p>${V.map((v) => `<button type="button" class="btn clair" data-v="${v}" style="--n:${couleurNiveau(v)}" aria-label="PDF des évaluations, ${esc(nomNiveau(v))}" ${pdfEnCours ? 'disabled' : ''}>${esc(nomNiveau(v))}</button>`).join('')}` : ''; if (Z.innerHTML !== h) { const f = Z.contains(document.activeElement) && document.activeElement.dataset.v; Z.innerHTML = h; if (f) $(`[data-v="${f}"]`, Z)?.focus({ preventScroll: true }); }
}
function dessinerCommun() {
  const ouverts = niveauxOuverts(), C = $('#maclasse'); // un niveau sans appli écrite est grisé : il ne prend jamais rien dans un autre
  C.hidden = !APPLIS.length; C.innerHTML = `<span>Ma classe</span>${NIVEAUX.map((n) => `<button type="button" data-niv="${n}" aria-pressed="${classe.includes(n)}" ${ouverts.includes(n) || classe.includes(n) ? '' : 'disabled'} style="--n:${couleurNiveau(n)}">${esc(nomNiveau(n))}${ouverts.includes(n) ? '' : '<small>Bientôt</small>'}</button>`).join('')}`;
  $$('button', C).forEach((x) => { x.onclick = () => {
    const n = x.dataset.niv, reste = classe.filter((v) => v !== n);
    if (classe.includes(n) && !reste.length) { annonce('Votre classe garde au moins un niveau : ajoutez l’autre d’abord.'); return; }
    classe = classeOk(classe.includes(n) ? reste : [...classe, n]); ecrire('classe', classe); dessiner(); interroger(); $(`#maclasse [data-niv="${n}"]`).focus();
  }; });
  const pleins = Object.keys(DEMIS).filter((d) => !estVide(jour[d]));
  $('#lien').disabled = !pleins.length; $('#lienvu').hidden = true;
  $('#quoilien').textContent = pleins.length ? `Le lien contient : ${pleins.map((d) => DEMIS[d].nom.toLowerCase()).join(' et ')}.` : 'Composez au moins un menu : le lien emportera le matin, l’après-midi, ou les deux.';
  const p = [...new Set(Object.values(jour).flatMap((m) => aOuvrir(m)))], ouvertes = [...APPLIS, ...modules()].filter((a) => estOuvert(a.id)), fermees = new Set(p.filter((id) => !estOuvert(id)).map((id) => serrureDe(appliDe(id)))).size;
  $('#cles').innerHTML = `${p.length ? `<button type="button" class="btn clair" id="ouvrir">${p.every(estOuvert) ? '🔓 Applis déverrouillées' : `🔒 Déverrouiller (${fermees})`}</button>` : ''}${ouvertes.length || T.ouvert() || retenu() ? `<button type="button" class="lien" id="fermer">Tout verrouiller${retenu() ? ' et oublier' : ''}</button>` : ''}${retenu() ? '<span class="note">Mot de passe retenu sur cet ordinateur.</span>' : ''}<button type="button" class="lien" id="trousseau">🔑 ${T.ouvert() ? `Mon trousseau (${T.cles().length - anciens().length})` : coffre() ? 'Ouvrir le trousseau' : 'Créer un trousseau'}</button>`;
  $('#trousseau').onclick = panneauTrousseau;
  if (p.length) $('#ouvrir').onclick = () => serrure(p);
  if ($('#fermer')) $('#fermer').onclick = () => { verrouillerTout(); T.fermer(); connus.clear(); oublierMemoire(); $('#papier').innerHTML = ''; dessiner(); annonce('Espaces enseignants verrouillés.'); };
}

// ───── Mots de passe : un par site (coffre commun), transmis à chacune de ses applis ; retenus seulement en mémoire, et dans le trousseau chiffré s'il existe
const MSG = { mdp: 'Mot de passe incorrect. Vérifiez avec 👁, puis réessayez.', absent: 'Cette appli n’a pas encore d’espace enseignant en ligne.', reseau: 'Le contenu ne s’est pas ouvert (connexion ?). Réessayez.', muet: 'L’appli ne répond pas. Vérifiez la connexion, puis réessayez.' };
const connus = new Map(); // serrure (site, ou appli seule) → mot de passe vérifié pendant cette séance (mémoire seulement) : il ouvre les autres applis du site
const motConnu = (a) => connus.get(serrureDe(a)) || T.motDe(serrureDe(a));
/** « Rester déverrouillé sur cet ordinateur » : tous les mots de passe connus, chiffrés avec une clé propre à ce navigateur (memoire.js). */
const retenu = () => M.forme(lire('memoire', null));
async function memoriser(oui = retenu()) {
  if (!oui) return;
  const b = await M.sceller({ ...Object.fromEntries(T.cles().map((k) => [k, T.motDe(k)])), ...Object.fromEntries(connus) });
  if (b) ecrire('memoire', b);
  if (!b || !retenu()) { ecrire('memoire', null); annonce('Ce navigateur ne peut pas le retenir (navigation privée ?).'); }
}
const oublierMemoire = () => { ecrire('memoire', null); return M.oublier(); };
const retenirMot = async (a, mdp) => { connus.set(serrureDe(a), mdp); await memoriser(); if (T.ouvert()) await garder(() => T.retenir(serrureDe(a), mdp)); };
/** Mots de passe des anciens sites, encore dans le trousseau : ils ne servent plus. */
const anciens = () => T.cles().filter((k) => APPLIS.some((a) => a.id === k && serrureDe(a) !== k));
const coffre = () => { const t = lire('trousseau', null); return T.forme(t) ? t : null; };
let dernier = null; // dernier bloc chiffré, pour la copie
let rang = Promise.resolve(); // un enregistrement à la fois
const garder = (f) => { rang = rang.then(async () => { const t = await f(); if (!t) return true; dernier = t; ecrire('trousseau', t); const ok = coffre()?.bloc === t.bloc; if (!ok) annonce('Ce navigateur n’enregistre rien (navigation privée ?) : le trousseau sera perdu à la fermeture.'); return ok; }); return rang; };
let nf = 0;
/** Un champ de mot de passe avec 👁. essai(valeur) renvoie '' si c'est bon, sinon le message à afficher. */
function champMdp(texte, bouton, essai, { neuf = false, rester = false } = {}) {
  const f = document.createElement('form'), id = `mdp-${nf++}`; f.className = 'cle'; f.autocomplete = 'off';
  const champ = (k, t) => `<label for="${id}${k}">${t}</label><div class="clel"><input class="champ" id="${id}${k}" type="password" autocomplete="${neuf ? 'new-password' : 'off'}" autocapitalize="off" spellcheck="false" required maxlength="200">${k ? '' : '<button type="button" class="btn clair oeil" aria-label="Afficher le mot de passe" aria-pressed="false">👁</button>'}${neuf && !k ? '' : `<button class="btn">${bouton}</button>`}</div>`;
  f.innerHTML = `${champ('', texte)}${neuf ? champ('b', 'Le même, encore une fois') : ''}${rester ? `<label class="case"><input type="checkbox" data-reste ${retenu() ? 'checked' : ''}> Rester déverrouillé sur cet ordinateur</label><p class="note avis" hidden>Seulement sur un ordinateur dont vous seule utilisez la session : sans mot de passe, toute personne qui l’ouvre voit les exercices et les corrections. « Tout verrouiller » annule ce choix.</p>` : ''}<p class="cmsg" role="alert"></p>`;
  const reste = $('[data-reste]', f), avis = () => { if (reste) $('.avis', f).hidden = !reste.checked; }; if (reste) reste.onchange = avis; avis();
  const L = $$('.clel input', f), oeil = $('.oeil', f), m = $('.cmsg', f), b = $('.btn:not(.oeil)', f);
  oeil.onclick = () => { const v = L[0].type === 'password'; L.forEach((c) => { c.type = v ? 'text' : 'password'; }); oeil.setAttribute('aria-pressed', String(v)); L[0].focus(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); if (b.disabled) return;
    if (neuf && L[0].value !== L[1].value) { m.textContent = 'Les deux mots de passe sont différents.'; L[1].select(); return; }
    b.disabled = true; m.textContent = 'Vérification…';
    const r = await essai(L[0].value); if (!r && reste) { if (reste.checked) await memoriser(true); else if (retenu()) await oublierMemoire(); dessinerCommun(); }
    b.disabled = false; m.textContent = r;
    if (r) { L[0].select(); return; } L.forEach((c) => { c.value = ''; });
  };
  return f;
}
const formAppli = (a, onOk) => champMdp(`Mot de passe de ${esc(nomSerrure(a))}`, 'Ouvrir', async (mdp) => {
  const r = await deverrouiller(a, mdp); if (r) return MSG[r];
  await retenirMot(a, mdp);
  dessiner(); onOk(); preouvrir(); return '';
}, { rester: true });
const formTrousseau = (onOk) => champMdp('🔑 Mot de passe du trousseau', 'Ouvrir', async (mdp) => {
  const t = coffre(); if (!t || !(await T.ouvrir(mdp, t))) return 'Ce n’est pas le mot de passe du trousseau. Vérifiez avec 👁, puis réessayez.';
  if ([...connus.keys()].some((id) => !T.connait(id))) for (const [id, m] of connus) if (!T.connait(id)) await garder(() => T.retenir(id, m));
  dessiner(); onOk(); preouvrir(); return '';
}, { rester: true });
// Un mot de passe déjà donné (ou le trousseau) ouvre les applis deux par deux : un ordinateur de classe est vite saturé.
let places = 2; const attente = [];
async function ouvrirSeule(a) {
  if (estOuvert(a.id)) return '';
  if (places) places--; else await new Promise((ok) => attente.push(ok));
  try {
    const mdp = motConnu(a); if (!mdp) return estOuvert(a.id) ? '' : 'mdp';
    const r = await deverrouiller(a, mdp);
    const k = serrureDe(a);
    if (r === 'mdp' && motConnu(a) === mdp && ![...APPLIS, ...modules()].some((x) => serrureDe(x) === k && estOuvert(x.id))) { connus.delete(k); if (T.connait(k)) await garder(() => T.retenir(k, '')); await memoriser(); } // changé depuis
    return r;
  } finally { const n = attente.shift(); if (n) n(); else places++; }
}
/** Dès que leur mot de passe est connu, les applis du menu s'ouvrent en coulisse. */
function preouvrir() { for (const id of new Set(Object.values(jour).flatMap((m) => aOuvrir(m)))) if (motConnu(appliDe(id)) && !estOuvert(id)) ouvrirSeule(appliDe(id)).then((r) => { if (!r) { dessiner(); choisir.paint?.(); } }); }
/** De quoi ouvrir une appli : rien à taper si le mot de passe du site est déjà connu ; sinon le trousseau s'il existe, sinon le mot de passe. */
function formulaire(a, onOk) {
  const z = document.createElement('div'); z.className = 'zcle';
  const appli = (note = '') => { z.innerHTML = note ? `<p class="note">${note}</p>` : ''; z.append(formAppli(a, onOk)); $('input', z).focus(); };
  const auto = async () => {
    z.innerHTML = `<p class="note" role="status">🔑 ${esc(a.nom)} : ouverture…</p>`;
    const r = await ouvrirSeule(a); if (!z.isConnected) return;
    if (!r) { dessiner(); onOk(); } else appli(r === 'mdp' ? `Le mot de passe de ${esc(nomSerrure(a))} a changé. Tapez le nouveau${T.ouvert() ? ' : il ira dans le trousseau' : ''}.` : MSG[r]);
  };
  const suite = () => (motConnu(a) ? auto() : appli(`${anciens().length ? 'Vos applis n’ont plus qu’un seul mot de passe. ' : ''}Une seule fois : ce mot de passe ira dans le trousseau.`));
  if (T.ouvert() || motConnu(a)) queueMicrotask(suite);
  else if (coffre()) {
    z.append(formTrousseau(suite));
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'lien', textContent: `Taper seulement le mot de passe de ${nomSerrure(a)}` }); b.onclick = () => appli(); z.append(b);
  } else z.append(formAppli(a, onOk));
  return z;
}
/** Panneau « Déverrouiller ». suite : ce qui attend l'ouverture ; sinon : bouton pour continuer sans tout ouvrir. */
function serrure(ids, { suite = null, sinon = '' } = {}) {
  const d = $('#serrure'); let sans = false;
  const groupes = []; // un mot de passe par groupe
  for (const id of ids) { const k = serrureDe(appliDe(id)), g = groupes.find((x) => x.k === k); if (g) g.ids.push(id); else groupes.push({ k, ids: [id] }); }
  const go = () => { if (!d.open) return; d.close(); suite?.(); };
  const paint = () => {
    const cle = coffre() && !T.ouvert() && !sans && !ids.every(estOuvert);
    d.innerHTML = `<div class="dtete"><h2 id="serrt">🔒 Déverrouiller</h2><button type="button" class="btn clair" data-f>Fermer</button></div><p class="note">${cle ? 'Un seul mot de passe : le trousseau ouvre toutes les applis du menu.' : 'Sans la case « Rester déverrouillé », tout est oublié quand vous fermez l’onglet ou actualisez la page.'}</p><ul class="serrures"></ul>${suite && sinon ? `<button type="button" class="btn clair" data-s>${sinon}</button>` : ''}${coffre() || groupes.length < 2 ? '' : '<p class="note astuce">🔑 Trop de mots de passe ? <button type="button" class="lien" data-t>Créer un trousseau</button> pour n’en taper qu’un.</p>'}`;
    const u = $('.serrures', d);
    if (cle) {
      const li = document.createElement('li'); li.append(formTrousseau(paint)); u.append(li);
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'lien', textContent: 'Taper les mots de passe un par un' }); b.onclick = () => { sans = true; paint(); }; u.after(b);
    } else for (const g of groupes) {
      const li = document.createElement('li'), restent = () => g.ids.filter((id) => !estOuvert(id)), a = appliDe(restent()[0] ?? g.ids[0]), noms = (l) => esc(l.map((id) => appliDe(id).nom).join(', '));
      li.dataset.a = g.k; li.style.cssText = g.ids.length > 1 ? '--c:var(--action)' : teinte(a);
      const ouverte = () => { li.innerHTML = `<p class="ok">🔓 ${noms(g.ids)} : ${g.ids.length > 1 ? 'ouvertes' : 'ouverte'}.</p>`; };
      u.append(li);
      const fait = async () => {
        if (restent().length) { // les autres applis du même site : rien d'autre à taper
          li.innerHTML = `<p class="note" role="status">🔑 Ouverture : ${noms(restent())}…</p>`;
          const r = await Promise.all(restent().map((id) => ouvrirSeule(appliDe(id)))); dessiner(); if (!li.isConnected) return;
          if (restent().length) { li.innerHTML = `<p class="cmsg" role="alert">${noms(restent())} : ${MSG[r.find(Boolean)] ?? MSG.muet}</p><button type="button" class="btn clair">Réessayer</button>`; $('button', li).onclick = fait; return; }
        }
        ouverte(); if (suite && ids.every(estOuvert)) go(); else if (!d.contains(document.activeElement?.closest?.('form'))) $('input', d)?.focus(); };
      if (!restent().length) ouverte(); else li.append((sans ? formAppli : formulaire)(a, fait));
    }
    $('[data-f]', d).onclick = () => d.close(); const s = $('[data-s]', d); if (s) s.onclick = go; const t = $('[data-t]', d); if (t) t.onclick = panneauTrousseau;
    $('input', d)?.focus();
  };
  paint(); if (!d.open) d.showModal();
}
/** Le trousseau : le créer, l'ouvrir, y ranger les mots de passe, en garder une copie. */
function panneauTrousseau() {
  const d = $('#serrure');
  const tete = (t) => `<div class="dtete"><h2 id="serrt">🔑 ${t}</h2><button type="button" class="btn clair" data-f>Fermer</button></div>`;
  const reprise = '<label class="btn clair fichier">Reprendre une copie<input type="file" accept=".json,application/json" class="cachefichier"></label>';
  const paint = () => {
    if (T.ouvert()) {
      d.innerHTML = `${tete('Mon trousseau')}<p class="note">Rangez ici chaque mot de passe, une seule fois. Il est vérifié avant d’être enregistré.</p><ul class="serrures"></ul>${anciens().length ? `<p class="note">Les mots de passe des anciens sites (${anciens().length}) ne servent plus. <button type="button" class="lien" data-v>Les retirer du trousseau</button></p>` : ''}<div class="actions"><button type="button" class="btn clair" data-c>Enregistrer une copie</button></div><p class="note">La copie est chiffrée. Elle sert à retrouver le trousseau sur l’ordinateur de la classe, ou si le navigateur l’efface.</p>`;
      if ($('[data-v]', d)) $('[data-v]', d).onclick = async () => { await garder(async () => { let t = null; for (const k of anciens()) t = await T.retenir(k, ''); return t; }); dessiner(); paint(); };
      const utiles = APPLIS.filter((x) => (x.pont && x.protege) || T.connait(serrureDe(x)));
      for (const a of utiles.filter((x, n) => utiles.findIndex((y) => serrureDe(y) === serrureDe(x)) === n)) {
        const k = serrureDe(a), nom = nomSerrure(a), li = document.createElement('li'); li.dataset.a = k; li.style.cssText = k === a.id ? teinte(a) : '--c:var(--action)'; $('.serrures', d).append(li);
        const range = () => { li.innerHTML = `<p class="ok">✓ ${esc(nom)} <button type="button" class="lien" data-x aria-label="Retirer ${esc(nom)} du trousseau">Retirer</button></p>`; $('[data-x]', li).onclick = async () => { await garder(() => T.retenir(k, '')); connus.delete(k); dessiner(); vide1(); }; };
        const vide1 = () => { li.replaceChildren(champMdp(`Mot de passe de ${esc(nom)}`, 'Ranger', async (mdp) => {
          const deja = estOuvert(a.id); if (deja) refermer(a.id);
          const r = await deverrouiller(a, mdp); if (r) return MSG[r];
          await retenirMot(a, mdp);
          if (!deja && !Object.values(jour).some((m) => aOuvrir(m).includes(a.id))) refermer(a.id); // pas au menu : inutile de la garder ouverte
          dessiner(); range(); $('input', d)?.focus(); return '';
        })); };
        if (T.connait(k)) range(); else vide1();
      }
      $('[data-c]', d).onclick = () => { const u = URL.createObjectURL(new Blob([JSON.stringify(coffre() ?? dernier)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: u, download: 'trousseau-dans-ma-classe.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); annonce('Copie chiffrée enregistrée dans vos téléchargements.'); };
    } else if (coffre()) {
      d.innerHTML = `${tete('Ouvrir le trousseau')}<div class="zcle"></div><button type="button" class="lien" data-o>J’ai oublié ce mot de passe</button> ${reprise}`;
      $('.zcle', d).append(formTrousseau(() => d.close()));
      $('[data-o]', d).onclick = () => {
        d.innerHTML = `${tete('Mot de passe oublié')}<p>Il ne peut pas être retrouvé. Vous pouvez supprimer ce trousseau et en créer un autre : il faudra y ranger de nouveau vos mots de passe. Vos applis et leurs exercices ne changent pas.</p><div class="actions"><button type="button" class="btn" data-s>Supprimer le trousseau</button><button type="button" class="btn clair" data-r>Revenir</button></div>`;
        $('[data-s]', d).onclick = () => { ecrire('trousseau', null); dessiner(); paint(); }; $('[data-r]', d).onclick = paint; $('[data-f]', d).onclick = () => d.close();
      };
    } else {
      d.innerHTML = `${tete('Créer un trousseau')}<p>Un seul mot de passe par séance, et toutes vos applis s’ouvrent.</p><p class="note">Vos mots de passe seront enregistrés dans ce navigateur, <b>chiffrés</b> : illisibles sans celui du trousseau. Choisissez-le long (${T.MINI} caractères au moins, par exemple quatre mots sans rapport), différent des autres, et notez-le en lieu sûr : il ne pourra pas être retrouvé.</p><div class="zcle"></div>${reprise}`;
      $('.zcle', d).append(champMdp('Mot de passe du nouveau trousseau', 'Créer', async (mdp) => {
        if (!T.assezLong(mdp)) return `Trop court : ${T.MINI} caractères au moins.`;
        if ([...connus.values()].includes(mdp)) return 'Choisissez un mot de passe différent de ceux de vos applis.';
        await garder(() => T.creer(mdp, Object.fromEntries(connus))); dessiner(); paint(); return '';
      }, { neuf: true }));
    }
    $('[data-f]', d).onclick = () => d.close();
    const f = $('.cachefichier', d); if (f) f.onchange = async () => {
      let t = null; try { if (f.files[0].size < 100000) t = JSON.parse(await f.files[0].text()); } catch { /* fichier illisible */ }
      if (!T.forme(t)) { annonce('Ce fichier n’est pas une copie du trousseau.'); return; }
      ecrire('trousseau', { trousseau: t.trousseau, v: 1, tours: t.tours, sel: t.sel, iv: t.iv, bloc: t.bloc }); dessiner(); paint(); annonce('Copie reprise. Ouvrez-la avec le mot de passe du trousseau.');
    };
    $('input:not([type=file])', d)?.focus();
  };
  paint(); if (!d.open) d.showModal();
}

// ───── « En classe » : l'écran de réglages de l'appli elle-même. ok(r) : réglages choisis ('' = ceux de l'appli)
function regler(i, ok) {
  const a = appliDe(i.a), d = $('#reglage'), av = i.r ? lireReglages(i.r) : null;
  d.className = 'teinte'; d.style.cssText = teinte(a);
  d.innerHTML = `<div class="dtete"><h2 id="regt">En classe · ${esc(a.nom)}${marque(i) ? ` · ${esc(marque(i))}` : ''}</h2><span class="note" role="status">Ouverture de l’appli…</span><span class="actions"><button type="button" class="btn clair" data-f>Annuler</button><button type="button" class="btn" data-o disabled>✓ ${[...menu.x, ...menu.p].includes(i) ? 'Enregistrer' : 'Ajouter au menu'}</button></span></div><div class="cadrereg"></div>`;
  const m = $('[role=status]', d), b = $('[data-o]', d), c = new Cadre(a, { zone: $('.cadrereg', d), titre: `Réglages de En classe, ${a.nom}` });
  d.addEventListener('close', () => { c.fermer(); d.innerHTML = ''; }, { once: true });
  $('[data-f]', d).onclick = () => d.close();
  c.demander('regler', { chapitre: i.c, ...(av ? { reglages: { prefs: av.prefs, adresse: av.adresse } } : {}) }, 20000).then((r) => {
    if (!r.ok) throw new Error(r.raison); m.textContent = 'Faites vos choix, puis validez.'; b.disabled = false;
  }).catch(() => { m.textContent = 'L’écran de réglages ne s’est pas ouvert. Vérifiez la connexion, puis réessayez.'; });
  b.onclick = async () => {
    b.disabled = true;
    const r = await c.demander('reglages').catch(() => ({ ok: false }));
    b.disabled = false;
    if (!r.ok || (r.reglages && !reglagesOk(r.reglages))) { m.textContent = r.raison === 'incomplet' ? 'Il manque un choix : cochez au moins une notion.' : 'Ces réglages n’ont pas pu être enregistrés.'; return; }
    const t = r.reglages ? ecrireReglages({ p: r.reglages.prefs, ...(r.reglages.adresse ? { a: r.reglages.adresse } : {}), s: String(r.resume ?? '').slice(0, 160) }) : '';
    d.close(); ok(t);
  };
  d.showModal();
}

// ───── Choisir : appli → chapitre → exercice (ou mode)
function choisir(s, { niveau = classe[0], commun = false } = {}) { // commun : le contenu choisi est pour toute la classe
  const d = $('#choix'), P = { a: null, c: null }; d.classList.remove('large');
  /** Déjà choisi au même endroit ? La leçon de toute la classe et celle d'un seul niveau sont deux choix (sauf s'il n'y a qu'un niveau : même liste à l'écran). */
  const meme = (i) => (x) => x.a === i.a && x.c === i.c && x.n === i.n && x.t === i.t && (classe.length < 2 || !!x.g === commun);
  const ajouter = (j) => {
    const i = commun ? { ...j, g: 1 } : j;
    if (!plusieursDe(s)) { menu[s] = [...menu[s].filter((x) => lieuDe(x) !== lieuDe(i)), i]; d.close(); change(); return; }
    const k = menu[s].findIndex(meme(i));
    if (k >= 0) menu[s].splice(k, 1); else menu[s].push(i);
    change(); paint();
  };
  const pris = (i) => menu[s].some(meme(i));
  /** Sur « Terminé » : pour les leçons, celles de cet endroit (toute la classe, ou ce niveau). */
  const combien = () => (s === 'l' && classe.length > 1 ? menu.l.filter((x) => lieuDe(x) === (commun ? 'tous' : niveau)) : menu[s]).length;
  function paint() {
    const a = P.a && appliDe(P.a), prot = s === 'e' || s === 'm';
    d.classList.toggle('teinte', !!a); if (a) d.style.cssText = teinte(a);
    const fil = `<nav class="fil" aria-label="Étapes">${[['Matière', 0], ...(a ? [[a.nom, 1]] : []), ...(P.c ? [[`${P.c} ${chapitre(P)}`, 2]] : [])].map(([t, k]) => `<button type="button" class="lien" data-r="${k}">${esc(t)}</button>`).join('<span aria-hidden="true">›</span>')}</nav>`;
    let corps = '';
    if (!a && !matieresDe(niveau).length) corps = SITES.some((x) => !x.etat) ? '<p class="note" role="status">Chargement des matières…</p>' : '<p>Le site des applis ne répond pas. Vérifiez la connexion, puis réessayez.</p><button type="button" class="btn" data-re>Réessayer</button>';
    else if (!a) corps = matieresDe(niveau).map((m) => `<h3 style="color:${m.couleur}">${esc(m.nom)}</h3><div class="applis">${m.applis.map((x) => {
      const non = !x.chapitres ? (x.etat === 'muet' ? 'Ne répond pas' : 'Chargement…') : prot && !(x.pont && x.protege) ? (x.etat === 'attente' ? 'Chargement…' : 'Pas encore d’espace enseignant relié') : '';
      return `<button type="button" class="appli" style="${teinte(x)}" data-a="${x.id}" ${non ? 'disabled' : ''}><img src="${esc(x.logo)}" alt=""><span>${esc(x.nom)}${non ? `<small>${non}</small>` : ''}</span></button>`;
    }).join('')}</div>`).join('');
    else if (!P.c) corps = `<ul class="chaps">${a.chapitres.map(([id, t]) => { const i = { a: a.id, c: id }; return `<li><button type="button" data-c="${esc(id)}" ${s === 'l' ? `aria-pressed="${pris(i)}"` : ''}><b>${esc(id)}</b> ${esc(t)}</button></li>`; }).join('')}</ul>`;
    else if (s === 'p') { const q = menu.p.find((x) => x.a === a.id && x.c === P.c && x.t === 'c' && !!x.g === commun);
      corps = `<h3>1. Un QCM sur ce chapitre</h3>${a.reglable ? `<div class="actions"><button type="button" class="btn grand${q ? '' : ' clair'}" data-q aria-pressed="${!!q}">${q ? '✓ QCM ajouté' : '+ Ajouter le QCM'}</button><button type="button" class="btn clair" data-qr>⚙ Régler</button></div><p class="note">${esc(q ? lireReglages(q.r ?? '')?.resume || 'QCM' : '8 questions de l’appli. « Régler » : nombre de questions, temps…')}</p>` : '<p class="note">Cette appli n’a pas encore de QCM relié.</p>'}<h3>2. Un exercice du manuel</h3><div id="exos"></div>`;
    } else corps = `${s === 'x' ? `<button type="button" class="btn grand" data-t="c">${a.reglable ? 'En classe : choisir l’activité, les niveaux…' : `${pris({ a: a.id, c: P.c, t: 'c' }) ? '✓ ' : ''}En classe : le mode TNI sur cette notion`}</button>${a.reglable ? `<p class="note dejac">${menu.x.filter((x) => x.a === a.id && x.c === P.c && x.t === 'c').map((x) => `✓ ${esc(lireReglages(x.r ?? '')?.resume || 'Réglages habituels de l’appli')}`).join('<br>') || 'QCM, niveaux, type d’exercices, nombre d’écrans, durée : tous les réglages de l’appli.'}</p>` : '<p class="note">Pour choisir ici l’activité et les niveaux, installez la dernière version du module dans cette appli.</p>'}<h3>Espace enseignant</h3>` : ''}<div id="exos"></div>`;
    d.innerHTML = `<div class="dtete"><h2 id="choixt">${SECTIONS[s].titre} · ${DEMIS[Object.keys(DEMIS).find((x) => jour[x] === menu)].nom.toLowerCase()}${commun ? ' · toute la classe' : niveauxOuverts().length > 1 ? ` · ${esc(nomNiveau(niveau))}` : ''}</h2><button type="button" class="btn ${plusieursDe(s) && combien() ? '' : 'clair'}" data-f>${plusieursDe(s) ? `Terminé (${combien()})` : 'Fermer'}</button></div>${commun ? `<div class="nivs" role="group" aria-label="Prendre dans les applis de"><span>Prendre dans les applis de</span>${classe.map((n) => `<button type="button" data-niv="${n}" aria-pressed="${n === niveau}" style="--n:${couleurNiveau(n)}">${esc(nomNiveau(n))}</button>`).join('')}</div>` : ''}${fil}${corps}`;
    $$('.nivs [data-niv]', d).forEach((b) => { b.onclick = () => { niveau = b.dataset.niv; P.a = P.c = null; paint(); $(`.nivs [data-niv="${niveau}"]`, d).focus(); }; });
    $('[data-f]', d).onclick = () => d.close();
    if ($('[data-re]', d)) $('[data-re]', d).onclick = () => { demarrer(); paint(); };
    $$('[data-r]', d).forEach((b) => { b.onclick = () => { const r = Number(b.dataset.r); if (r < 1) P.a = null; if (r < 2) P.c = null; paint(); }; });
    $$('[data-a]', d).forEach((b) => { b.onclick = () => { P.a = b.dataset.a; paint(); }; });
    $$('[data-c]', d).forEach((b) => { b.onclick = () => { if (s === 'l') { const v = b.dataset.c, y = d.scrollTop; ajouter({ a: P.a, c: v }); $$('[data-c]', d).find((x) => x.dataset.c === v)?.focus({ preventScroll: true }); d.scrollTop = y; return; } P.c = b.dataset.c; paint(); }; });
    const t = $('[data-t]', d); if (t) t.onclick = () => {
      if (!a.reglable) { ajouter({ a: P.a, c: P.c, t: 'c' }); return; }
      regler({ a: P.a, c: P.c, t: 'c' }, (r) => { menu.x.push({ a: P.a, c: P.c, t: 'c', ...(r ? { r } : {}) }); change(); paint(); annonce('Ajouté au menu.'); });
    };
    const qcm = () => ({ a: P.a, c: P.c, t: 'c', r: reglagesQcm(P.c) }), lequel = () => menu.p.findIndex((x) => x.a === P.a && x.c === P.c && x.t === 'c' && !!x.g === commun);
    if ($('[data-q]', d)) $('[data-q]', d).onclick = () => { ajouter(qcm()); $('[data-q]', d).focus(); };
    if ($('[data-qr]', d)) $('[data-qr]', d).onclick = () => { const k = lequel(), i = k >= 0 ? menu.p[k] : qcm(); regler(i, (r) => { const n = lequel(), j = { ...i, r: r || i.r, ...(commun ? { g: 1 } : {}) }; if (n >= 0) menu.p[n] = j; else menu.p.push(j); change(); paint(); annonce('QCM enregistré.'); }); };
    const z = $('#exos', d); if (!z) return;
    if (!(a.pont && a.protege)) z.innerHTML = '<p class="note">Cette appli n’a pas encore d’espace enseignant relié.</p>';
    else if (!estOuvert(a.id)) { z.innerHTML = '<p class="note">🔒 La liste des exercices est protégée.</p>'; z.append(formulaire(a, paint)); }
    else {
      const l = exercicesDe(a.id, P.c);
      z.innerHTML = l.length ? `<div class="exos">${l.map((e) => { const i = { a: a.id, c: P.c, n: e.n, ...(s === 'x' || s === 'p' ? { t: 'p' } : {}) }; return `<button type="button" data-n="${esc(e.n)}" aria-pressed="${pris(i)}"><b>${esc(e.n)}</b> ${esc(e.titre)}</button>`; }).join('')}</div>` : '<p class="note">Aucun exercice dans ce chapitre.</p>';
      $$('[data-n]', z).forEach((b) => { b.onclick = () => ajouter({ a: P.a, c: P.c, n: b.dataset.n, ...(s === 'x' || s === 'p' ? { t: 'p' } : {}) }); });
    }
  }
  choisir.paint = () => d.open && !d.contains(document.activeElement?.closest?.('form')) && paint();
  paint(); d.showModal();
}
/** Évaluations, entraînements : la matière et le chapitre une seule fois, puis les exercices de chaque niveau, dans sa propre appli. */
function choisirEnsemble(s) {
  const d = $('#choix'), P = { base: null, c: null, ch: {} }; // ch : niveau → un autre chapitre que celui des autres
  const de = (n) => appliDe(cleAppli(P.base, n)), et = (l) => l.map(nomNiveau).join(l.length > 2 ? ', ' : ' et ');
  const chap = (n) => { const v = P.ch[n] ?? P.c; return de(n).chapitres?.some(([id]) => id === v) ? v : ''; };
  const pareil = (i) => (x) => x.a === i.a && x.c === i.c && x.n === i.n && x.t === i.t;
  const basculer = (i) => { const k = menu[s].findIndex(pareil(i)); if (k >= 0) menu[s].splice(k, 1); else menu[s].push(i); change(); paint(); };
  function matieres() { // celles de tous les niveaux de la classe, réunies par leur nom
    const M = [];
    for (const n of classe) for (const m of matieresDe(n)) {
      let g = M.find((x) => x.nom === m.nom); if (!g) M.push(g = { nom: m.nom, couleur: m.couleur, applis: [] });
      for (const a of m.applis) { const b = baseDe(a.id), o = g.applis.find((x) => x.base === b); if (o) o.l.push(a); else g.applis.push({ base: b, l: [a] }); }
    }
    return M;
  }
  function colonne(n) {
    const a = de(n), c = chap(n), tete = `<h4><span class="niv" style="--n:${couleurNiveau(n)}">${esc(nomNiveau(n))}</span></h4>`;
    if (!a.url) return `<div class="colonne" data-n="${n}">${tete}<p class="note">Pas encore de ${esc(P.nom)} en ${esc(nomNiveau(n))}.</p></div>`;
    return `<div class="colonne" data-n="${n}">${tete}<label class="chap">Chapitre <select class="champ">${c ? '' : '<option value="">À choisir</option>'}${(a.chapitres ?? []).map(([id, t]) => `<option value="${esc(id)}" ${id === c ? 'selected' : ''}>${esc(id)} ${esc(t)}</option>`).join('')}</select></label>${c ? '' : `<p class="note">Pas de chapitre ${esc(P.c)} en ${esc(nomNiveau(n))} : choisissez le plus proche.</p>`}${c && s === 'x' ? `<button type="button" class="btn" data-t>${a.reglable ? 'En classe : régler et ajouter' : 'En classe'}</button>` : ''}${c && s === 'p' && a.reglable ? `<button type="button" class="btn${menu.p.some((x) => x.a === a.id && x.c === c && x.t === 'c') ? '' : ' clair'}" data-q aria-pressed="${menu.p.some((x) => x.a === a.id && x.c === c && x.t === 'c')}">${menu.p.some((x) => x.a === a.id && x.c === c && x.t === 'c') ? '✓ QCM ajouté' : '+ Ajouter le QCM'}</button><p class="note">Puis un exercice du manuel :</p>` : ''}<div class="zexos"></div></div>`;
  }
  function paint() {
    const a = P.base && de(classe.find((n) => de(n).url)); d.classList.toggle('teinte', !!a); d.classList.add('large'); if (a) d.style.cssText = teinte(a);
    let corps = '';
    if (!P.base) corps = matieres().map((m) => `<h3 style="color:${m.couleur}">${esc(m.nom)}</h3><div class="applis">${m.applis.map(({ base, l }) => {
      const pretes = l.filter((x) => x.chapitres), non = l.length < 2 ? `Seulement en ${nomNiveau(l[0].niveau)}` : pretes.length < l.length ? (l.some((x) => x.etat === 'muet') ? 'Ne répond pas' : 'Chargement…') : '', x = l[0];
      return `<button type="button" class="appli" style="${teinte(x)}" data-a="${base}" ${non ? 'disabled' : ''}><img src="${esc(x.logo)}" alt=""><span>${esc(x.nom)}${non || l.length < classe.length ? `<small>${esc(non || et(l.map((y) => y.niveau)))}</small>` : ''}</span></button>`;
    }).join('')}</div>`).join('') || '<p class="note">Chargement des matières…</p>';
    else if (!P.c) {
      const C = new Map(); for (const n of classe) for (const [id, t] of de(n).chapitres ?? []) C.set(id, [...(C.get(id) ?? []), [n, t]]);
      corps = `<ul class="chaps">${[...C].map(([id, l]) => `<li><button type="button" data-c="${esc(id)}"><b>${esc(id)}</b> <span>${new Set(l.map(([, t]) => t)).size > 1 ? l.map(([n, t]) => `<small>${esc(nomNiveau(n))} : ${esc(t)}</small>`).join('') : esc(l[0][1])}${l.length < classe.length && l.length < 2 ? ` <small>Seulement en ${esc(nomNiveau(l[0][0]))}</small>` : ''}</span></button></li>`).join('')}</ul>`;
    } else corps = `<div class="colonnes" style="--nb:${classe.length}">${classe.map(colonne).join('')}</div>`;
    d.innerHTML = `<div class="dtete"><h2 id="choixt">${SECTIONS[s].titre} · ${DEMIS[Object.keys(DEMIS).find((x) => jour[x] === menu)].nom.toLowerCase()} · ${esc(et(classe))}</h2><button type="button" class="btn ${menu[s].length ? '' : 'clair'}" data-f>Terminé (${menu[s].length})</button></div>
      <nav class="fil" aria-label="Étapes">${[['Matière', 0], ...(P.base ? [[P.nom, 1]] : []), ...(P.c ? [[`Chapitre ${P.c}`, 2]] : [])].map(([t, k]) => `<button type="button" class="lien" data-r="${k}">${esc(t)}</button>`).join('<span aria-hidden="true">›</span>')}</nav>${corps}`;
    $('[data-f]', d).onclick = () => d.close();
    $$('[data-r]', d).forEach((b) => { b.onclick = () => { const r = Number(b.dataset.r); if (r < 1) P.base = null; if (r < 2) { P.c = null; P.ch = {}; } paint(); }; });
    $$('[data-a]', d).forEach((b) => { b.onclick = () => { P.base = b.dataset.a; P.nom = de(classe.find((n) => de(n).url)).nom; paint(); }; });
    $$('[data-c]', d).forEach((b) => { b.onclick = () => { P.c = b.dataset.c; paint(); }; });
    const serrures = new Set(); // un seul champ par mot de passe
    $$('.colonne', d).forEach((z) => {
      const n = z.dataset.n, x = de(n), c = chap(n), e = $('.zexos', z); if (!e) return;
      $('select', z).onchange = (v) => { P.ch[n] = v.target.value; paint(); $(`[data-n="${n}"] select`, d).focus(); };
      const t = $('[data-t]', z); if (t) t.onclick = () => { const i = { a: x.id, c, t: 'c' }; if (!x.reglable) basculer(i); else regler(i, (r) => { menu.x.push({ ...i, ...(r ? { r } : {}) }); change(); paint(); annonce(`Ajouté au menu, en ${nomNiveau(n)}.`); }); };
      const q = $('[data-q]', z); if (q) q.onclick = () => { basculer({ a: x.id, c, t: 'c', r: reglagesQcm(c) }); $(`.colonne[data-n="${n}"] [data-q]`, d)?.focus(); };
      const deja = s === 'x' ? menu.x.filter((i) => i.a === x.id && i.c === c && i.t === 'c') : []; if (deja.length) t.insertAdjacentHTML('afterend', `<p class="note dejac">${deja.map((i) => `✓ ${esc(lireReglages(i.r ?? '')?.resume || 'En classe')}`).join('<br>')}</p>`);
      if (!c) return;
      if (!(x.pont && x.protege)) e.innerHTML = '<p class="note">Pas encore d’espace enseignant relié.</p>';
      else if (!estOuvert(x.id)) { const k = serrureDe(x); if (serrures.has(k) && !motConnu(x)) e.innerHTML = '<p class="note">🔒 S’ouvrira avec le même mot de passe.</p>'; else e.append(formulaire(x, paint)); serrures.add(k); }
      else {
        const l = exercicesDe(x.id, c), de1 = (v) => ({ a: x.id, c, n: v, ...(s === 'x' || s === 'p' ? { t: 'p' } : {}) });
        e.innerHTML = l.length ? `<div class="exos">${l.map((v) => `<button type="button" data-n="${esc(v.n)}" aria-pressed="${menu[s].some(pareil(de1(v.n)))}"><b>${esc(v.n)}</b> ${esc(v.titre)}</button>`).join('')}</div>` : '<p class="note">Aucun exercice dans ce chapitre.</p>';
        $$('[data-n]', e).forEach((b) => { b.onclick = () => { basculer(de1(b.dataset.n)); $(`.colonne[data-n="${n}"] .zexos [data-n="${CSS.escape(b.dataset.n)}"]`, d)?.focus(); }; });
      }
    });
  }
  choisir.paint = () => d.open && !d.contains(document.activeElement?.closest?.('form')) && document.activeElement?.tagName !== 'SELECT' && paint();
  paint(); d.showModal();
}
$$('.ajout').forEach((b) => { b.onclick = () => { choisirDemi(b.closest('[data-demi]').dataset.demi); choisir(b.closest('[data-sec]').dataset.sec); }; });

// ───── Projeter, imprimer, partager
const notes = { matin: {}, aprem: {} }; // ce qui est écrit sur le cahier du jour : en mémoire, jusqu'à la fermeture ou l'actualisation
for (const [d, { nom, x: fin }] of Object.entries(DEMIS)) {
$(`#projeter${fin}`).onclick = () => {
  const menu = jour[d];
  const go = () => projeter(menu, 0, { onMission: (i, changee) => { const m = missionDe(i); if (m) ecrire('missions-cours', noterCours(nettoyerCours(lire('missions-cours', [])), i, nbSeances(m, i.n), aujourdhui())); if (changee) ecrire('menu', jour); }, notes: notes[d], niveau: classe[0], onTaches: () => { if (!menu.n?.length) delete menu.n; ecrire('menu', jour); }, niveaux: classe.length > 1 ? classe.map((id) => ({ id, nom: nomNiveau(id), couleur: couleurNiveau(id) })) : [], appliDe, titre: classe.length > 1 ? titreNu : titre, chapitre, formulaire, onFin: () => { dessiner(); $(`#projeter${fin}`).focus(); } });
  const p = aOuvrir(menu, 'pmxt');
  if (p.every(estOuvert)) go(); else serrure(p, { suite: go, sinon: 'Projeter quand même (les écrans verrouillés demanderont le mot de passe)' });
};
const pdf = (v) => {
  const E = evalsDe(jour[d], v), p = aOuvrir({ ...vide(), e: E }, 'e'), nv = v ? nomNiveau(v) : '';
  const go = async () => {
    if (pdfEnCours) return; const z = $('#papier'); pdfEnCours = true; dessiner(); annonce('Préparation du PDF…');
    try {
      if (E.some((i) => !appliDe(i.a).url)) throw new Error(APPLIS.length ? 'introuvable' : 'muet');
      const evals = await Promise.all(E.map(async (i) => ({ ex: await exercice(i.a, i.n), matiere: appliDe(i.a).nom, chapitre: chapitre(i), reelle: appliDe(i.a).reelle })));
      let rangs = null;
      if ($(`#lignes${fin}`).checked) { annonce(''); rangs = await choisirLignes(E.map((i, k) => ({ i, auto: pourExercice(baseDe(i.a), evals[k].ex, niveauDe(i.a)) })), nv); if (!rangs) { pdfEnCours = false; dessiner(); return; } annonce('Préparation du PDF…'); }
      z.hidden = false;
      const longs = await preparer(z, evals, { rangs, niveau: nv });
      z.hidden = true; // invisible à l'écran ; la feuille de style d'impression la montre
      const av = document.title; document.title = `Évaluations ${nv ? `${nv} ` : ''}${nom.toLowerCase()} ${new Date().toLocaleDateString('fr-FR').replaceAll('/', '-')}`;
      const imp = () => imprimer().then((ok) => { document.title = av; annonce(ok ? `Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».${evals.some((e) => e.reelle) ? ' Pour mesurer les figures de géométrie, imprimez à 100 %.' : ''}` : 'L’impression est bloquée ici (aperçu de claude.ai). Elle marche sur votre site.'); });
      if (longs.length) avertir(longs.map((k) => `${evals[k - 1].matiere} n° ${evals[k - 1].ex.n}`), imp, () => { document.title = av; }); else await imp();
    } catch (e) { annonce(e.message === 'introuvable' ? 'Un exercice n’existe plus dans son appli : remplacez-le.' : 'Le PDF n’a pas pu être préparé. Vérifiez la connexion, puis réessayez.'); }
    pdfEnCours = false; dessiner();
  };
  if (p.every(estOuvert)) go(); else serrure(p, { suite: go });
};
/** Une page A4 par niveau de la mission. */
const papierMissions = (lieu) => {
  const T = (jour[d].t ?? []).filter((i) => !lieu || lieuMission(i) === lieu), p = aOuvrir({ ...vide(), t: T }, 't'), nv = lieu && lieu !== 'tous' ? nomNiveau(lieu) : '';
  const go = async () => {
    if (pdfEnCours) return; const z = $('#papier'); pdfEnCours = true; dessiner(); annonce('Préparation des feuilles…');
    try {
      if (T.some((i) => !moduleDe(i.v))) throw new Error(APPLIS.length ? 'introuvable' : 'muet');
      const L = (await Promise.all(T.map(async (i) => (await feuilles(moduleDe(i.v).id, i)).map((fiche) => ({ fiche, classe: i.g ? classe.map(nomNiveau).join(' · ') : nomNiveau(i.v) }))))).flat();
      z.hidden = false; await preparerMissions(z, L); z.hidden = true;
      const av = document.title; document.title = `Missions ${nv ? `${nv} ` : ''}${nom.toLowerCase()} ${new Date().toLocaleDateString('fr-FR').replaceAll('/', '-')}`;
      const ok = await imprimer(); document.title = av; annonce(ok ? `${L.length} feuille${L.length > 1 ? 's' : ''}, une par niveau. Dans la fenêtre d’impression, choisissez le nombre d’exemplaires, ou « Enregistrer au format PDF ».` : 'L’impression est bloquée ici (aperçu de claude.ai). Elle marche sur votre site.');
    } catch (e) { z.hidden = true; annonce(e.message === 'introuvable' ? 'Une mission n’existe plus : remplacez-la dans le menu.' : 'Les feuilles n’ont pas pu être préparées. Vérifiez la connexion, puis réessayez.'); }
    pdfEnCours = false; dessiner();
  };
  if (p.every(estOuvert)) go(); else serrure(p, { suite: go });
};
$(`#feuilles${fin}`).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) papierMissions(b.dataset.v); };
$(`#pdf${fin}`).onclick = () => pdf(''); $(`#pdfs${fin}`).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) pdf(b.dataset.v); };
$(`#vider${fin}`).onclick = () => { const av = jour[d]; jour[d] = vide(); notes[d] = {}; change(); const z = $('#toast'); annonce(''); z.innerHTML = 'Menu vidé. <button type="button">Annuler</button>'; $('button', z).onclick = () => { jour[d] = av; change(); z.classList.remove('on'); }; };
}
/** Combien de lignes de Seyès sous chaque évaluation ? Proposition du site, ajustée avec − et + ; les choix sont retenus (numéro d'exercice → nombre). */
function choisirLignes(L, nv = '') {
  const d = $('#serrure'), choix = lire('lignes', {}) ?? {}, cle = ({ i }) => `${i.a}.${i.n}`;
  const val = L.map((x) => { const v = choix[cle(x)]; return Number.isInteger(v) && v >= 0 && v <= MAXI ? v : x.auto; });
  return new Promise((ok) => {
    let rep = null;
    const mot = (n) => (n ? `${n} ligne${n > 1 ? 's' : ''}` : 'aucune');
    d.innerHTML = `<div class="dtete"><h2 id="serrt">Lignes pour écrire${nv ? ` · ${esc(nv)}` : ''}</h2><button type="button" class="btn clair" data-f>Annuler</button></div><p class="note">Nombre de lignes de Seyès sous chaque exercice. Le site propose, vous ajustez : vos choix sont retenus.</p>
      <ul class="nblignes">${L.map((x, k) => `<li style="${teinte(appliDe(x.i.a))}"><span class="quoi"><b>${esc(appliDe(x.i.a).nom)} <span class="no">${esc(x.i.n)}</span></b><small>${esc(chapitre(x.i))}</small></span><button type="button" class="btn clair" data-k="${k}" data-d="-1" aria-label="Une ligne de moins, ${esc(titre(x.i))}">−</button><output aria-live="polite">${mot(val[k])}</output><button type="button" class="btn clair" data-k="${k}" data-d="1" aria-label="Une ligne de plus, ${esc(titre(x.i))}">+</button></li>`).join('')}</ul>
      <div class="actions"><button type="button" class="btn" data-o>Préparer le PDF</button><button type="button" class="lien" data-r>Revenir aux propositions</button></div>`;
    const montre = () => $$('output', d).forEach((o, k) => { o.textContent = mot(val[k]); });
    $$('[data-d]', d).forEach((b) => { b.onclick = () => { const k = Number(b.dataset.k); val[k] = Math.max(0, Math.min(MAXI, val[k] + Number(b.dataset.d))); montre(); }; });
    $('[data-r]', d).onclick = () => { L.forEach((x, k) => { val[k] = x.auto; }); montre(); };
    $('[data-f]', d).onclick = () => d.close();
    $('[data-o]', d).onclick = () => { L.forEach((x, k) => { if (val[k] === x.auto) delete choix[cle(x)]; else choix[cle(x)] = val[k]; }); ecrire('lignes', choix); rep = val; d.close(); };
    d.addEventListener('close', () => ok(rep), { once: true });
    d.showModal(); $('[data-o]', d).focus();
  });
}
function avertir(longs, oui, non) {
  const d = $('#serrure'), s = longs.length > 1;
  d.innerHTML = `<h2 id="serrt">Exercice${s ? 's' : ''} plus long${s ? 's' : ''} qu’une page</h2><p>${esc(longs.join(', '))} : même avec de petits documents, ${s ? 'ces exercices ne tiennent' : 'cet exercice ne tient'} pas sur une page A4. ${s ? 'Ils seront coupés' : 'Il sera coupé'} entre deux questions.</p><div class="actions"><button type="button" class="btn" data-o>Imprimer quand même</button><button type="button" class="btn clair" data-f>Annuler</button></div>`;
  $('[data-o]', d).onclick = () => { d.close(); oui(); }; $('[data-f]', d).onclick = () => { d.close(); non(); };
  d.showModal();
}
$('#lien').onclick = async () => {
  const l = `${location.origin}${location.pathname}#${coderJour(jour)}`, v = $('#lienvu'); v.value = l; v.hidden = false;
  try { await navigator.clipboard.writeText(l); annonce('Lien copié ! Ouvrez-le en classe : tout sera prêt.'); } catch { v.select(); annonce('Copiez le lien affiché.'); }
};
function depuisLien() {
  if (!/^#[ma]=/.test(location.hash)) return;
  let t = location.hash.slice(1); try { t = decodeURIComponent(t); } catch { /* lien abîmé */ }
  const j = decoderJour(t, idAppli); history.replaceState(null, '', location.pathname + location.search);
  const pleins = Object.keys(MOMENTS).filter((d) => !estVide(j[d]));
  if (!pleins.length) { annonce('Ce lien ne contient pas de menu lisible.'); return; }
  jour = j; menu = jour.matin; change(); interroger(); annonce(`Menu chargé depuis le lien : ${pleins.map((d) => DEMIS[d].nom.toLowerCase()).join(' et ')}.`);
}
window.addEventListener('hashchange', depuisLien);
dessiner(); depuisLien();
/** Les chapitres à jour, seulement pour les niveaux de la classe et ceux du menu, et une fois le catalogue du site reçu. */
function interroger() {
  const utiles = new Set([...classe, ...niveauxDe(jour)]), l = APPLIS.filter((a) => !a.vue && utiles.has(a.niveau) && SITES.find((s) => s.id === a.site.id).etat);
  l.forEach((a) => { a.vue = true; });
  actualiser(l, (a) => { if (a.chapitres) ecrire(`chap:${a.id}`, { chapitres: a.chapitres, pont: a.pont, protege: a.protege, projection: a.projection, reelle: a.reelle, reglable: a.reglable }); dessiner(); choisir.paint?.(); });
}
/** Le catalogue de chaque site, puis les chapitres à jour de ses applis. Sans réponse, le dernier catalogue reçu sert encore. */
function demarrer() {
  for (const s of SITES) {
    s.etat = '';
    charger(s).then((c) => {
      s.etat = c ? 'pret' : 'muet'; if (c) { ecrire(`catalogue:${s.id}`, c); souvenirs(); }
      dessiner(); choisir.paint?.(); preouvrir();
      APPLIS.forEach((a) => { if (a.site.id === s.id) a.vue = false; }); interroger();
    });
  }
}
demarrer();
// Mot de passe retenu sur cet ordinateur : les applis du menu s'ouvrent toutes seules.
if (retenu()) M.relire(lire('memoire', null)).then((o) => { if (!retenu()) return; if (!o) { ecrire('memoire', null); dessiner(); return; } for (const [k, v] of Object.entries(o)) if (!connus.has(k)) connus.set(k, v); dessiner(); choisir.paint?.(); preouvrir(); });
