// Dans ma classe ! — composer le menu du jour, le projeter, l'imprimer, le partager.
import { MATIERES, APPLIS, appliDe, teinte } from './catalogue.js';
import { MAX, vide, codeActuel, MOMENTS, nettoyerJour, coderJour, decoderJour, estVide, protegees, ecrireReglages, lireReglages } from './menu.js';
import { Cadre, actualiser, estOuvert, exercicesDe, exercice, deverrouiller, refermer, verrouillerTout } from './pont.js';
import { chapitresOk, reglagesOk, esc } from './valide.js';
import * as T from './trousseau.js';
import { pourExercice, MAXI } from './lignes.js';
import { projeter } from './projection.js';
import { preparer, imprimer } from './papier.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), IDS = APPLIS.map((a) => a.id);

// ───── Mémoire du navigateur : le menu (identifiants) et la liste publique des chapitres. Jamais d'exercice.
// Seul cas où des mots de passe y sont : le trousseau, chiffré (trousseau.js), et seulement si l'enseignante l'a créé.
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(`dans-ma-classe:${k}`)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(`dans-ma-classe:${k}`, JSON.stringify(v)); } catch { /* navigation privée */ } };
let jour = nettoyerJour(lire('menu', null), IDS);
ecrire('menu', jour); // anciens codes de chapitres convertis une fois pour toutes
let menu = jour.matin; // la demi-journée en cours de réglage
for (const a of APPLIS) { const c = lire(`chap:${a.id}`, null); if (chapitresOk(c?.chapitres)) Object.assign(a, { chapitres: c.chapitres.map(([id, t]) => [codeActuel(a.id, id), t]), pont: c.pont === true, protege: c.protege === true, projection: c.projection === true, reelle: c.reelle === true, reglable: c.reglable === true }); }

const SECTIONS = {
  e: { titre: 'Évaluations', aide: 'Autant d’exercices que vous voulez : à imprimer, et à noter dans le cahier.', bouton: 'Ajouter des évaluations' },
  m: { titre: 'Modelage', aide: 'Un exercice à côté d’une page de cahier, pour montrer comment faire.', bouton: 'Choisir l’exercice' },
  l: { titre: 'Leçon', aide: 'Le mode Apprendre complet, ouvert sur le chapitre.', bouton: 'Choisir la leçon' },
  x: { titre: 'Entraînements', aide: 'Autant que vous voulez : « En classe » sur l’ardoise, ou un exercice de l’espace enseignant.', bouton: 'Ajouter des entraînements' },
};
const chapitre = (i) => appliDe(i.a).chapitres?.find(([id]) => id === i.c)?.[1] ?? `chapitre ${i.c}`;
const titre = (i) => `${appliDe(i.a).nom} · ${chapitre(i)}${i.n ? ` · n° ${i.n}` : ''}`;
const DEMIS = { matin: { nom: 'Matin', du: 'du matin', ico: '☀️', x: '' }, aprem: { nom: 'Après-midi', du: 'de l’après-midi', ico: '🌤️', x: '-a' } }; // x : fin des identifiants de la page
const change = () => { ecrire('menu', jour); dessiner(); };
let tt = 0;
function annonce(t) { const z = $('#toast'); z.textContent = t; z.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => z.classList.remove('on'), 5000); }

// ───── Page de composition
app.innerHTML = `<header class="tete"><img src="assets/logo.png" alt="" width="168" height="168"><div><h1>Dans ma classe !</h1><p>Je compose le menu du jour, je le projette, j’imprime les évaluations.</p></div></header>
  <div class="commun"><button type="button" class="btn" id="lien">🔗 Copier le lien</button><span class="note" id="quoilien"></span><div id="cles"></div><input class="champ" id="lienvu" readonly hidden aria-label="Lien des menus"></div>
  ${Object.entries(DEMIS).map(([d, { nom, du, ico, x }]) => `<section class="demi" data-demi="${d}" aria-labelledby="h-${d}"><h2 id="h-${d}"><span aria-hidden="true">${ico}</span> ${nom}</h2>
  <div class="page"><div class="cols">${Object.entries(SECTIONS).map(([s, t], k) => `<section class="bloc" data-sec="${s}" aria-labelledby="h-${s}${x}"><h3 id="h-${s}${x}"><span class="num" aria-hidden="true">${k + 1}</span> ${t.titre}</h3><p class="note">${t.aide}</p><ol class="items"></ol><button type="button" class="btn clair ajout">+ ${t.bouton}</button></section>`).join('')}</div>
  <aside class="lance" aria-label="Lancer le menu ${du}"><h3>Menu ${du}</h3><p id="resume${x}"></p>
    <button type="button" class="btn grand" id="projeter${x}">▶ Projeter au tableau</button>
    <button type="button" class="btn clair" id="pdf${x}">🖨 PDF des évaluations</button><label class="case"><input type="checkbox" id="lignes${x}"> Ajouter un espace Seyès pour écrire après chaque exercice</label>
    <button type="button" class="lien" id="vider${x}">Vider le menu ${du}</button></aside></div></section>`).join('')}
  <footer class="pied">Le lien ne contient que des numéros : ni exercice, ni mot de passe.</footer>
  <dialog id="choix" aria-labelledby="choixt"></dialog><dialog id="serrure" aria-labelledby="serrt"></dialog><dialog id="reglage" aria-labelledby="regt"></dialog>`;

const choisirDemi = (d) => { menu = jour[d]; };
function dessiner() { Object.keys(DEMIS).forEach(dessinerDemi); dessinerCommun(); }
function dessinerDemi(d) {
  const menu = jour[d], { x: fin } = DEMIS[d], D = $(`[data-demi="${d}"]`), ici = () => { choisirDemi(d); };
  for (const s of Object.keys(SECTIONS)) {
    const z = $(`[data-sec="${s}"]`, D), l = menu[s];
    $('.items', z).innerHTML = l.map((i, k) => {
      const a = appliDe(i.a), perdu = (a.etat === 'pret' && !a.chapitres.some(([id]) => id === i.c)) || (i.n && estOuvert(i.a) && !exercicesDe(i.a).some((e) => e.n === i.n));
      return `<li style="${teinte(a)}"><img src="${a.logo}" alt=""><span class="quoi"><b>${esc(a.nom)}${i.n ? ` <span class="no">${esc(i.n)}</span>` : ''}</b><small>${esc(chapitre(i))}${s === 'x' ? ` · ${i.t === 'c' ? 'En classe' : 'Espace enseignant'}` : ''}</small>${i.r ? `<small class="regl">${esc(lireReglages(i.r)?.resume || 'Réglages choisis')}</small>` : ''}${perdu ? '<small class="perdu">Introuvable dans l’appli : à remplacer.</small>' : ''}</span>
        <span class="ordre">${i.t === 'c' && a.reglable ? `<button type="button" data-g="${k}" aria-label="Régler ${esc(titre(i))}" title="Activité, niveaux, durée…">⚙</button>` : ''}${MAX[s] > 1 ? `<button type="button" data-m="-1" data-k="${k}" ${k ? '' : 'disabled'} aria-label="Monter ${esc(titre(i))}">↑</button><button type="button" data-m="1" data-k="${k}" ${k < l.length - 1 ? '' : 'disabled'} aria-label="Descendre ${esc(titre(i))}">↓</button>` : ''}<button type="button" data-x="${k}" aria-label="Retirer ${esc(titre(i))}">✕</button></span></li>`;
    }).join('');
    const b = $('.ajout', z); b.textContent = MAX[s] === 1 && l.length ? 'Changer' : `+ ${SECTIONS[s].bouton}`;
    $$('[data-m]', z).forEach((x) => { x.onclick = () => { const k = Number(x.dataset.k), v = k + Number(x.dataset.m); [l[k], l[v]] = [l[v], l[k]]; change(); ($(`[data-m="${x.dataset.m}"][data-k="${v}"]:not(:disabled)`, z) ?? $('[data-m]:not(:disabled)', z))?.focus(); }; });
    $$('[data-g]', z).forEach((x) => { x.onclick = () => { ici(); const i = l[Number(x.dataset.g)]; regler(i, (r) => { if (r) i.r = r; else delete i.r; change(); }); }; });
    $$('[data-x]', z).forEach((x) => { x.onclick = () => { l.splice(Number(x.dataset.x), 1); change(); b.focus(); }; });
  }
  const n = Object.values(menu).reduce((t, l) => t + l.length, 0);
  $(`#resume${fin}`).textContent = n ? `${n} élément${n > 1 ? 's' : ''} : ${Object.keys(SECTIONS).filter((s) => menu[s].length).map((s) => `${menu[s].length} ${SECTIONS[s].titre.toLowerCase().replace(/s$/, menu[s].length > 1 ? 's' : '')}`).join(', ')}.` : 'Encore vide. Commencez par la partie 1, ou par celle que vous voulez.';
  $(`#projeter${fin}`).disabled = $(`#vider${fin}`).hidden = !n; $(`#pdf${fin}`).disabled = !menu.e.length;
}
function dessinerCommun() {
  const pleins = Object.keys(DEMIS).filter((d) => !estVide(jour[d]));
  $('#lien').disabled = !pleins.length; $('#lienvu').hidden = true;
  $('#quoilien').textContent = pleins.length ? `Le lien contient : ${pleins.map((d) => DEMIS[d].nom.toLowerCase()).join(' et ')}.` : 'Composez au moins un menu : le lien emportera le matin, l’après-midi, ou les deux.';
  const p = [...new Set(Object.values(jour).flatMap((m) => protegees(m)))], ouvertes = IDS.filter(estOuvert);
  $('#cles').innerHTML = `${p.length ? `<button type="button" class="btn clair" id="ouvrir">${p.every(estOuvert) ? '🔓 Applis déverrouillées' : `🔒 Déverrouiller (${p.filter((a) => !estOuvert(a)).length})`}</button>` : ''}${ouvertes.length || T.ouvert() ? '<button type="button" class="lien" id="fermer">Tout verrouiller</button>' : ''}<button type="button" class="lien" id="trousseau">🔑 ${T.ouvert() ? `Mon trousseau (${T.nombre()})` : coffre() ? 'Ouvrir le trousseau' : 'Créer un trousseau'}</button>`;
  $('#trousseau').onclick = panneauTrousseau;
  if (p.length) $('#ouvrir').onclick = () => serrure(p);
  if ($('#fermer')) $('#fermer').onclick = () => { verrouillerTout(); T.fermer(); connus.clear(); $('#papier').innerHTML = ''; dessiner(); annonce('Espaces enseignants verrouillés.'); };
}

// ───── Mots de passe : un par appli, transmis à l'appli ; retenus seulement en mémoire, et dans le trousseau chiffré s'il existe
const MSG = { mdp: 'Mot de passe incorrect. Vérifiez avec 👁, puis réessayez.', absent: 'Cette appli n’a pas encore d’espace enseignant en ligne.', reseau: 'Le contenu ne s’est pas ouvert (connexion ?). Réessayez.', muet: 'L’appli ne répond pas. Vérifiez la connexion, puis réessayez.' };
const connus = new Map(); // appli → mot de passe vérifié pendant cette séance (mémoire seulement), pour le ranger si un trousseau est créé
const coffre = () => { const t = lire('trousseau', null); return T.forme(t) ? t : null; };
let dernier = null; // dernier bloc chiffré, pour la copie
let rang = Promise.resolve(); // un enregistrement à la fois
const garder = (f) => { rang = rang.then(async () => { const t = await f(); if (!t) return true; dernier = t; ecrire('trousseau', t); const ok = coffre()?.bloc === t.bloc; if (!ok) annonce('Ce navigateur n’enregistre rien (navigation privée ?) : le trousseau sera perdu à la fermeture.'); return ok; }); return rang; };
let nf = 0;
/** Un champ de mot de passe avec 👁. essai(valeur) renvoie '' si c'est bon, sinon le message à afficher. */
function champMdp(texte, bouton, essai, { neuf = false } = {}) {
  const f = document.createElement('form'), id = `mdp-${nf++}`; f.className = 'cle'; f.autocomplete = 'off';
  const champ = (k, t) => `<label for="${id}${k}">${t}</label><div class="clel"><input class="champ" id="${id}${k}" type="password" autocomplete="${neuf ? 'new-password' : 'off'}" autocapitalize="off" spellcheck="false" required maxlength="200">${k ? '' : '<button type="button" class="btn clair oeil" aria-label="Afficher le mot de passe" aria-pressed="false">👁</button>'}${neuf && !k ? '' : `<button class="btn">${bouton}</button>`}</div>`;
  f.innerHTML = `${champ('', texte)}${neuf ? champ('b', 'Le même, encore une fois') : ''}<p class="cmsg" role="alert"></p>`;
  const L = $$('input', f), oeil = $('.oeil', f), m = $('.cmsg', f), b = $('.btn:not(.oeil)', f);
  oeil.onclick = () => { const v = L[0].type === 'password'; L.forEach((c) => { c.type = v ? 'text' : 'password'; }); oeil.setAttribute('aria-pressed', String(v)); L[0].focus(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); if (b.disabled) return;
    if (neuf && L[0].value !== L[1].value) { m.textContent = 'Les deux mots de passe sont différents.'; L[1].select(); return; }
    b.disabled = true; m.textContent = 'Vérification…';
    const r = await essai(L[0].value);
    b.disabled = false; m.textContent = r;
    if (r) L[0].select(); else L.forEach((c) => { c.value = ''; });
  };
  return f;
}
const formAppli = (a, onOk) => champMdp(`Mot de passe de ${esc(a.nom)}`, 'Ouvrir', async (mdp) => {
  const r = await deverrouiller(a, mdp); if (r) return MSG[r];
  connus.set(a.id, mdp); if (T.ouvert()) await garder(() => T.retenir(a.id, mdp));
  dessiner(); onOk(); return '';
});
const formTrousseau = (onOk) => champMdp('🔑 Mot de passe du trousseau', 'Ouvrir', async (mdp) => {
  const t = coffre(); if (!t || !(await T.ouvrir(mdp, t))) return 'Ce n’est pas le mot de passe du trousseau. Vérifiez avec 👁, puis réessayez.';
  if ([...connus.keys()].some((id) => !T.connait(id))) for (const [id, m] of connus) if (!T.connait(id)) await garder(() => T.retenir(id, m));
  dessiner(); onOk(); preouvrir(); return '';
});
// Le trousseau ouvre les applis deux par deux : un ordinateur de classe est vite saturé.
let places = 2; const attente = [];
async function parTrousseau(a) {
  if (estOuvert(a.id)) return '';
  if (places) places--; else await new Promise((ok) => attente.push(ok));
  try {
    const mdp = T.motDe(a.id); if (!mdp) return estOuvert(a.id) ? '' : 'mdp';
    const r = await deverrouiller(a, mdp);
    if (r === 'mdp' && T.motDe(a.id) === mdp) await garder(() => T.retenir(a.id, '')); // changé dans l'appli depuis
    return r;
  } finally { const n = attente.shift(); if (n) n(); else places++; }
}
/** Dès que le trousseau est ouvert, les applis du menu s'ouvrent en coulisse. */
function preouvrir() { for (const id of new Set(Object.values(jour).flatMap((m) => protegees(m)))) if (T.connait(id) && !estOuvert(id)) parTrousseau(appliDe(id)).then((r) => { if (!r) { dessiner(); choisir.paint?.(); } }); }
/** De quoi ouvrir une appli : le trousseau s'il existe, sinon son mot de passe. */
function formulaire(a, onOk) {
  const z = document.createElement('div'); z.className = 'zcle';
  const appli = (note = '') => { z.innerHTML = note ? `<p class="note">${note}</p>` : ''; z.append(formAppli(a, onOk)); $('input', z).focus(); };
  const auto = async () => {
    z.innerHTML = `<p class="note" role="status">🔑 ${esc(a.nom)} : ouverture avec le trousseau…</p>`;
    const r = await parTrousseau(a); if (!z.isConnected) return;
    if (!r) { dessiner(); onOk(); } else appli(r === 'mdp' ? `Le mot de passe de ${esc(a.nom)} a changé. Tapez le nouveau : il ira dans le trousseau.` : MSG[r]);
  };
  const suite = () => (T.connait(a.id) ? auto() : appli('Une seule fois : ce mot de passe ira dans le trousseau.'));
  if (T.ouvert()) queueMicrotask(suite);
  else if (coffre()) {
    z.append(formTrousseau(suite));
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'lien', textContent: `Taper seulement le mot de passe de ${a.nom}` }); b.onclick = () => appli(); z.append(b);
  } else z.append(formAppli(a, onOk));
  return z;
}
/** Panneau « Déverrouiller ». suite : ce qui attend l'ouverture ; sinon : bouton pour continuer sans tout ouvrir. */
function serrure(ids, { suite = null, sinon = '' } = {}) {
  const d = $('#serrure'); let sans = false;
  const go = () => { if (!d.open) return; d.close(); suite?.(); };
  const paint = () => {
    const cle = coffre() && !T.ouvert() && !sans && !ids.every(estOuvert);
    d.innerHTML = `<div class="dtete"><h2 id="serrt">🔒 Déverrouiller</h2><button type="button" class="btn clair" data-f>Fermer</button></div><p class="note">${cle ? 'Un seul mot de passe : le trousseau ouvre toutes les applis du menu.' : 'Une seule fois par séance : tout est oublié quand vous fermez l’onglet ou actualisez la page.'}</p><ul class="serrures"></ul>${suite && sinon ? `<button type="button" class="btn clair" data-s>${sinon}</button>` : ''}${coffre() ? '' : '<p class="note astuce">🔑 Trop de mots de passe ? <button type="button" class="lien" data-t>Créer un trousseau</button> pour n’en taper qu’un.</p>'}`;
    const u = $('.serrures', d);
    if (cle) {
      const li = document.createElement('li'); li.append(formTrousseau(paint)); u.append(li);
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'lien', textContent: 'Taper les mots de passe un par un' }); b.onclick = () => { sans = true; paint(); }; u.after(b);
    } else for (const id of ids) {
      const li = document.createElement('li'), a = appliDe(id); li.dataset.a = id; li.style.cssText = teinte(a);
      const ouverte = () => { li.innerHTML = `<p class="ok">🔓 ${esc(a.nom)} : ouverte.</p>`; };
      u.append(li);
      if (estOuvert(id)) ouverte(); else if (sans) li.append(formAppli(a, () => fait())); else li.append(formulaire(a, () => fait()));
      const fait = () => { ouverte(); if (suite && ids.every(estOuvert)) go(); else if (!d.contains(document.activeElement?.closest?.('form'))) $('input', d)?.focus(); };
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
      d.innerHTML = `${tete('Mon trousseau')}<p class="note">Rangez ici le mot de passe de chaque appli, une seule fois. Chacun est vérifié avant d’être enregistré.</p><ul class="serrures"></ul><div class="actions"><button type="button" class="btn clair" data-c>Enregistrer une copie</button></div><p class="note">La copie est chiffrée. Elle sert à retrouver le trousseau sur l’ordinateur de la classe, ou si le navigateur l’efface.</p>`;
      for (const a of APPLIS.filter((x) => (x.pont && x.protege) || T.connait(x.id))) {
        const li = document.createElement('li'); li.dataset.a = a.id; li.style.cssText = teinte(a); $('.serrures', d).append(li);
        const range = () => { li.innerHTML = `<p class="ok">✓ ${esc(a.nom)} <button type="button" class="lien" data-x aria-label="Retirer ${esc(a.nom)} du trousseau">Retirer</button></p>`; $('[data-x]', li).onclick = async () => { await garder(() => T.retenir(a.id, '')); connus.delete(a.id); dessiner(); vide1(); }; };
        const vide1 = () => { li.replaceChildren(champMdp(`Mot de passe de ${esc(a.nom)}`, 'Ranger', async (mdp) => {
          const deja = estOuvert(a.id); if (deja) refermer(a.id);
          const r = await deverrouiller(a, mdp); if (r) return MSG[r];
          connus.set(a.id, mdp); await garder(() => T.retenir(a.id, mdp));
          if (!deja && !Object.values(jour).some((m) => protegees(m).includes(a.id))) refermer(a.id); // pas au menu : inutile de la garder ouverte
          dessiner(); range(); $('input', d)?.focus(); return '';
        })); };
        if (T.connait(a.id)) range(); else vide1();
      }
      $('[data-c]', d).onclick = () => { const u = URL.createObjectURL(new Blob([JSON.stringify(coffre() ?? dernier)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: u, download: 'trousseau-dans-ma-classe.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); annonce('Copie chiffrée enregistrée dans vos téléchargements.'); };
    } else if (coffre()) {
      d.innerHTML = `${tete('Ouvrir le trousseau')}<div class="zcle"></div><button type="button" class="lien" data-o>J’ai oublié ce mot de passe</button> ${reprise}`;
      $('.zcle', d).append(formTrousseau(() => d.close()));
      $('[data-o]', d).onclick = () => {
        d.innerHTML = `${tete('Mot de passe oublié')}<p>Il ne peut pas être retrouvé. Vous pouvez supprimer ce trousseau et en créer un autre : il faudra y ranger de nouveau le mot de passe de chaque appli. Vos applis et leurs exercices ne changent pas.</p><div class="actions"><button type="button" class="btn" data-s>Supprimer le trousseau</button><button type="button" class="btn clair" data-r>Revenir</button></div>`;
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
  d.innerHTML = `<div class="dtete"><h2 id="regt">En classe · ${esc(a.nom)}</h2><span class="note" role="status">Ouverture de l’appli…</span><span class="actions"><button type="button" class="btn clair" data-f>Annuler</button><button type="button" class="btn" data-o disabled>✓ ${i.r || menu.x.includes(i) ? 'Enregistrer' : 'Ajouter au menu'}</button></span></div><div class="cadrereg"></div>`;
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
function choisir(s) {
  const d = $('#choix'), P = { a: null, c: null };
  const ajouter = (i) => {
    if (MAX[s] === 1) { menu[s] = [i]; d.close(); change(); return; }
    const k = menu[s].findIndex((x) => x.a === i.a && x.c === i.c && x.n === i.n && x.t === i.t);
    if (k >= 0) menu[s].splice(k, 1); else menu[s].push(i);
    change(); paint();
  };
  const pris = (i) => menu[s].some((x) => x.a === i.a && x.c === i.c && x.n === i.n && x.t === i.t);
  function paint() {
    const a = P.a && appliDe(P.a), prot = s === 'e' || s === 'm';
    d.classList.toggle('teinte', !!a); if (a) d.style.cssText = teinte(a);
    const fil = `<nav class="fil" aria-label="Étapes">${[['Matière', 0], ...(a ? [[a.nom, 1]] : []), ...(P.c ? [[`${P.c} ${chapitre(P)}`, 2]] : [])].map(([t, k]) => `<button type="button" class="lien" data-r="${k}">${esc(t)}</button>`).join('<span aria-hidden="true">›</span>')}</nav>`;
    let corps = '';
    if (!a) corps = MATIERES.map((m) => `<h3 style="color:${m.couleur}">${m.nom}</h3><div class="applis">${m.applis.map((x) => {
      const non = !x.chapitres ? (x.etat === 'muet' ? 'Ne répond pas' : 'Chargement…') : prot && !(x.pont && x.protege) ? (x.etat === 'attente' ? 'Chargement…' : 'Pas encore d’espace enseignant relié') : '';
      return `<button type="button" class="appli" style="${teinte(x)}" data-a="${x.id}" ${non ? 'disabled' : ''}><img src="${x.logo}" alt=""><span>${x.nom}${non ? `<small>${non}</small>` : ''}</span></button>`;
    }).join('')}</div>`).join('');
    else if (!P.c) corps = `<ul class="chaps">${a.chapitres.map(([id, t]) => { const i = { a: a.id, c: id }; return `<li><button type="button" data-c="${esc(id)}" ${s === 'l' ? `aria-pressed="${pris(i)}"` : ''}><b>${esc(id)}</b> ${esc(t)}</button></li>`; }).join('')}</ul>`;
    else corps = `${s === 'x' ? `<button type="button" class="btn grand" data-t="c">${a.reglable ? 'En classe : choisir l’activité, les niveaux…' : `${pris({ a: a.id, c: P.c, t: 'c' }) ? '✓ ' : ''}En classe : le mode TNI sur cette notion`}</button>${a.reglable ? `<p class="note dejac">${menu.x.filter((x) => x.a === a.id && x.c === P.c && x.t === 'c').map((x) => `✓ ${esc(lireReglages(x.r ?? '')?.resume || 'Réglages habituels de l’appli')}`).join('<br>') || 'QCM, niveaux, type d’exercices, nombre d’écrans, durée : tous les réglages de l’appli.'}</p>` : '<p class="note">Pour choisir ici l’activité et les niveaux, installez la dernière version du module dans cette appli.</p>'}<h3>Espace enseignant</h3>` : ''}<div id="exos"></div>`;
    d.innerHTML = `<div class="dtete"><h2 id="choixt">${SECTIONS[s].titre} · ${DEMIS[Object.keys(DEMIS).find((x) => jour[x] === menu)].nom.toLowerCase()}</h2><button type="button" class="btn ${MAX[s] > 1 && menu[s].length ? '' : 'clair'}" data-f>${MAX[s] > 1 ? `Terminé (${menu[s].length})` : 'Fermer'}</button></div>${fil}${corps}`;
    $('[data-f]', d).onclick = () => d.close();
    $$('[data-r]', d).forEach((b) => { b.onclick = () => { const r = Number(b.dataset.r); if (r < 1) P.a = null; if (r < 2) P.c = null; paint(); }; });
    $$('[data-a]', d).forEach((b) => { b.onclick = () => { P.a = b.dataset.a; paint(); }; });
    $$('[data-c]', d).forEach((b) => { b.onclick = () => { if (s === 'l') { ajouter({ a: P.a, c: b.dataset.c }); return; } P.c = b.dataset.c; paint(); }; });
    const t = $('[data-t]', d); if (t) t.onclick = () => {
      if (!a.reglable) { ajouter({ a: P.a, c: P.c, t: 'c' }); return; }
      regler({ a: P.a, c: P.c, t: 'c' }, (r) => { menu.x.push({ a: P.a, c: P.c, t: 'c', ...(r ? { r } : {}) }); change(); paint(); annonce('Ajouté au menu.'); });
    };
    const z = $('#exos', d); if (!z) return;
    if (!(a.pont && a.protege)) z.innerHTML = '<p class="note">Cette appli n’a pas encore d’espace enseignant relié.</p>';
    else if (!estOuvert(a.id)) { z.innerHTML = '<p class="note">🔒 La liste des exercices est protégée.</p>'; z.append(formulaire(a, paint)); }
    else {
      const l = exercicesDe(a.id, P.c);
      z.innerHTML = l.length ? `<div class="exos">${l.map((e) => { const i = { a: a.id, c: P.c, n: e.n, ...(s === 'x' ? { t: 'p' } : {}) }; return `<button type="button" data-n="${esc(e.n)}" aria-pressed="${pris(i)}"><b>${esc(e.n)}</b> ${esc(e.titre)}</button>`; }).join('')}</div>` : '<p class="note">Aucun exercice dans ce chapitre.</p>';
      $$('[data-n]', z).forEach((b) => { b.onclick = () => ajouter({ a: P.a, c: P.c, n: b.dataset.n, ...(s === 'x' ? { t: 'p' } : {}) }); });
    }
  }
  choisir.paint = () => d.open && !d.contains(document.activeElement?.closest?.('form')) && paint();
  paint(); d.showModal();
}
$$('.ajout').forEach((b) => { b.onclick = () => { choisirDemi(b.closest('[data-demi]').dataset.demi); choisir(b.closest('[data-sec]').dataset.sec); }; });

// ───── Projeter, imprimer, partager
for (const [d, { nom, x: fin }] of Object.entries(DEMIS)) {
$(`#projeter${fin}`).onclick = () => {
  const menu = jour[d];
  const go = () => projeter(menu, 0, { appliDe, titre, chapitre, formulaire, onFin: () => { dessiner(); $(`#projeter${fin}`).focus(); } });
  const p = protegees(menu, 'mx');
  if (p.every(estOuvert)) go(); else serrure(p, { suite: go, sinon: 'Projeter quand même (les écrans verrouillés demanderont le mot de passe)' });
};
$(`#pdf${fin}`).onclick = () => {
  const menu = jour[d];
  const p = protegees(menu, 'e');
  const go = async () => {
    const b = $(`#pdf${fin}`), z = $('#papier'); b.disabled = true; annonce('Préparation du PDF…');
    try {
      const evals = await Promise.all(menu.e.map(async (i) => ({ ex: await exercice(i.a, i.n), matiere: appliDe(i.a).nom, chapitre: chapitre(i), reelle: appliDe(i.a).reelle })));
      let rangs = null;
      if ($(`#lignes${fin}`).checked) { annonce(''); rangs = await choisirLignes(menu.e.map((i, k) => ({ i, auto: pourExercice(i.a, evals[k].ex) }))); if (!rangs) { b.disabled = false; return; } annonce('Préparation du PDF…'); }
      z.hidden = false;
      const longs = await preparer(z, evals, { rangs });
      z.hidden = true; // invisible à l'écran ; la feuille de style d'impression la montre
      const av = document.title; document.title = `Évaluations ${nom.toLowerCase()} ${new Date().toLocaleDateString('fr-FR').replaceAll('/', '-')}`;
      const imp = () => imprimer().then((ok) => { document.title = av; annonce(ok ? `Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».${evals.some((e) => e.reelle) ? ' Pour mesurer les figures de géométrie, imprimez à 100 %.' : ''}` : 'L’impression est bloquée ici (aperçu de claude.ai). Elle marche sur votre site.'); });
      if (longs.length) avertir(longs.map((k) => `${evals[k - 1].matiere} n° ${evals[k - 1].ex.n}`), imp, () => { document.title = av; }); else await imp();
    } catch (e) { annonce(e.message === 'introuvable' ? 'Un exercice n’existe plus dans son appli : remplacez-le.' : 'Le PDF n’a pas pu être préparé. Vérifiez la connexion, puis réessayez.'); }
    b.disabled = !menu.e.length;
  };
  if (p.every(estOuvert)) go(); else serrure(p, { suite: go });
};
$(`#vider${fin}`).onclick = () => { const av = jour[d]; jour[d] = vide(); change(); const z = $('#toast'); annonce(''); z.innerHTML = 'Menu vidé. <button type="button">Annuler</button>'; $('button', z).onclick = () => { jour[d] = av; change(); z.classList.remove('on'); }; };
}
/** Combien de lignes de Seyès sous chaque évaluation ? Proposition du site, ajustée avec − et + ; les choix sont retenus (numéro d'exercice → nombre). */
function choisirLignes(L) {
  const d = $('#serrure'), choix = lire('lignes', {}) ?? {}, cle = ({ i }) => `${i.a}.${i.n}`;
  const val = L.map((x) => { const v = choix[cle(x)]; return Number.isInteger(v) && v >= 0 && v <= MAXI ? v : x.auto; });
  return new Promise((ok) => {
    let rep = null;
    const mot = (n) => (n ? `${n} ligne${n > 1 ? 's' : ''}` : 'aucune');
    d.innerHTML = `<div class="dtete"><h2 id="serrt">Lignes pour écrire</h2><button type="button" class="btn clair" data-f>Annuler</button></div><p class="note">Nombre de lignes de Seyès sous chaque exercice. Le site propose, vous ajustez : vos choix sont retenus.</p>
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
  const j = decoderJour(t, IDS); history.replaceState(null, '', location.pathname + location.search);
  const pleins = Object.keys(MOMENTS).filter((d) => !estVide(j[d]));
  if (!pleins.length) { annonce('Ce lien ne contient pas de menu lisible.'); return; }
  jour = j; menu = jour.matin; change(); annonce(`Menu chargé depuis le lien : ${pleins.map((d) => DEMIS[d].nom.toLowerCase()).join(' et ')}.`);
}
window.addEventListener('hashchange', depuisLien);
dessiner(); depuisLien();
// Chapitres à jour : chaque appli en ligne est interrogée, comme dans « Je révise, je mémorise ».
actualiser(APPLIS, (a) => { if (a.chapitres) ecrire(`chap:${a.id}`, { chapitres: a.chapitres, pont: a.pont, protege: a.protege, projection: a.projection, reelle: a.reelle, reglable: a.reglable }); dessiner(); choisir.paint?.(); });
