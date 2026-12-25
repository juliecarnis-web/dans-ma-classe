// Dans ma classe ! — composer le menu du jour, le projeter, l'imprimer, le partager.
import { MATIERES, APPLIS, appliDe, teinte } from './catalogue.js';
import { MAX, vide, MOMENTS, nettoyerJour, coderJour, decoderJour, estVide, protegees, ecrireReglages, lireReglages } from './menu.js';
import { Cadre, actualiser, estOuvert, exercicesDe, exercice, deverrouiller, verrouillerTout } from './pont.js';
import { chapitresOk, reglagesOk, esc } from './valide.js';
import { projeter } from './projection.js';
import { preparer, imprimer } from './papier.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), IDS = APPLIS.map((a) => a.id);

// ───── Mémoire du navigateur : le menu (identifiants) et la liste publique des chapitres. Jamais d'exercice ni de mot de passe.
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(`dans-ma-classe:${k}`)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(`dans-ma-classe:${k}`, JSON.stringify(v)); } catch { /* navigation privée */ } };
let jour = nettoyerJour(lire('menu', null), IDS);
let menu = jour.matin; // la demi-journée en cours de réglage
for (const a of APPLIS) { const c = lire(`chap:${a.id}`, null); if (chapitresOk(c?.chapitres)) Object.assign(a, { chapitres: c.chapitres, pont: c.pont === true, protege: c.protege === true, projection: c.projection === true, reelle: c.reelle === true, reglable: c.reglable === true }); }

const SECTIONS = {
  e: { titre: 'Évaluations', aide: 'De 1 à 7 exercices : à imprimer, et à noter dans le cahier.', bouton: 'Ajouter des évaluations' },
  m: { titre: 'Modelage', aide: 'Un exercice à côté d’une page de cahier, pour montrer comment faire.', bouton: 'Choisir l’exercice' },
  l: { titre: 'Leçon', aide: 'Le mode Apprendre complet, ouvert sur le chapitre.', bouton: 'Choisir la leçon' },
  x: { titre: 'Entraînements', aide: 'De 1 à 10 : « En classe » sur l’ardoise, ou un exercice de l’espace enseignant.', bouton: 'Ajouter des entraînements' },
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
    const b = $('.ajout', z); b.hidden = l.length >= MAX[s] && MAX[s] > 1; b.textContent = MAX[s] === 1 && l.length ? 'Changer' : `+ ${SECTIONS[s].bouton}`;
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
  $('#cles').innerHTML = `${p.length ? `<button type="button" class="btn clair" id="ouvrir">${p.every(estOuvert) ? '🔓 Applis déverrouillées' : `🔒 Déverrouiller (${p.filter((a) => !estOuvert(a)).length})`}</button>` : ''}${ouvertes.length ? '<button type="button" class="lien" id="fermer">Tout verrouiller</button>' : ''}`;
  if (p.length) $('#ouvrir').onclick = () => serrure(p);
  if (ouvertes.length) $('#fermer').onclick = () => { verrouillerTout(); $('#papier').innerHTML = ''; dessiner(); annonce('Espaces enseignants verrouillés.'); };
}

// ───── Mots de passe : un par appli, transmis à l'appli puis oubliés
const MSG = { mdp: 'Mot de passe incorrect. Vérifiez avec 👁, puis réessayez.', absent: 'Cette appli n’a pas encore d’espace enseignant en ligne.', reseau: 'Le contenu ne s’est pas ouvert (connexion ?). Réessayez.', muet: 'L’appli ne répond pas. Vérifiez la connexion, puis réessayez.' };
let nf = 0;
function formulaire(a, onOk) {
  const f = document.createElement('form'), id = `mdp-${a.id}-${nf++}`; f.className = 'cle'; f.autocomplete = 'off';
  f.innerHTML = `<label for="${id}">Mot de passe de ${esc(a.nom)}</label><div class="clel"><input class="champ" id="${id}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="200"><button type="button" class="btn clair oeil" aria-label="Afficher le mot de passe" aria-pressed="false">👁</button><button class="btn">Ouvrir</button></div><p class="cmsg" role="alert"></p>`;
  const champ = $('input', f), oeil = $('.oeil', f);
  oeil.onclick = () => { const v = champ.type === 'password'; champ.type = v ? 'text' : 'password'; oeil.setAttribute('aria-pressed', String(v)); champ.focus(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const b = $('.btn:not(.oeil)', f), m = $('.cmsg', f); if (b.disabled) return;
    b.disabled = true; m.textContent = 'Vérification…';
    const r = await deverrouiller(a, champ.value);
    b.disabled = false;
    if (!r) { champ.value = ''; dessiner(); onOk(); return; }
    m.textContent = MSG[r]; champ.select();
  };
  return f;
}
/** Panneau « Déverrouiller ». suite : ce qui attend l'ouverture ; sinon : bouton pour continuer sans tout ouvrir. */
function serrure(ids, { suite = null, sinon = '' } = {}) {
  const d = $('#serrure');
  const go = () => { d.close(); suite?.(); };
  const paint = () => {
    d.innerHTML = `<div class="dtete"><h2 id="serrt">🔒 Déverrouiller</h2><button type="button" class="btn clair" data-f>Fermer</button></div><p class="note">Un mot de passe par appli, une seule fois par séance. Il est oublié quand vous fermez l’onglet ou actualisez la page.</p><ul class="serrures"></ul>${suite && sinon ? `<button type="button" class="btn clair" data-s>${sinon}</button>` : ''}`;
    for (const id of ids) { const li = document.createElement('li'); li.dataset.a = id; li.style.cssText = teinte(appliDe(id)); if (estOuvert(id)) li.innerHTML = `<p class="ok">🔓 ${esc(appliDe(id).nom)} : ouverte.</p>`; else li.append(formulaire(appliDe(id), () => { if (suite && ids.every(estOuvert)) go(); else paint(); })); $('.serrures', d).append(li); }
    $('[data-f]', d).onclick = () => d.close(); const s = $('[data-s]', d); if (s) s.onclick = go;
    $('input', d)?.focus();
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
    if (k >= 0) menu[s].splice(k, 1); else if (menu[s].length >= MAX[s]) { annonce(`${MAX[s]} au maximum.`); return; } else menu[s].push(i);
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
    d.innerHTML = `<div class="dtete"><h2 id="choixt">${SECTIONS[s].titre} · ${DEMIS[Object.keys(DEMIS).find((x) => jour[x] === menu)].nom.toLowerCase()}</h2><button type="button" class="btn ${MAX[s] > 1 && menu[s].length ? '' : 'clair'}" data-f>${MAX[s] > 1 ? `Terminé (${menu[s].length}/${MAX[s]})` : 'Fermer'}</button></div>${fil}${corps}`;
    $('[data-f]', d).onclick = () => d.close();
    $$('[data-r]', d).forEach((b) => { b.onclick = () => { const r = Number(b.dataset.r); if (r < 1) P.a = null; if (r < 2) P.c = null; paint(); }; });
    $$('[data-a]', d).forEach((b) => { b.onclick = () => { P.a = b.dataset.a; paint(); }; });
    $$('[data-c]', d).forEach((b) => { b.onclick = () => { if (s === 'l') { ajouter({ a: P.a, c: b.dataset.c }); return; } P.c = b.dataset.c; paint(); }; });
    const t = $('[data-t]', d); if (t) t.onclick = () => {
      if (!a.reglable) { ajouter({ a: P.a, c: P.c, t: 'c' }); return; }
      if (menu.x.length >= MAX.x) { annonce(`${MAX.x} au maximum.`); return; }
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
      z.hidden = false;
      const longs = await preparer(z, evals, { seyes: $(`#lignes${fin}`).checked });
      z.hidden = true; // invisible à l'écran ; la feuille de style d'impression la montre
      const av = document.title; document.title = `Évaluations ${nom.toLowerCase()} ${new Date().toLocaleDateString('fr-FR').replaceAll('/', '-')}`;
      const imp = () => imprimer().then((ok) => { document.title = av; annonce(ok ? `Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».${evals.some((e) => e.reelle) ? ' Pour mesurer les figures de géométrie, imprimez à 100 %.' : ''}` : 'L’impression est bloquée ici (aperçu de claude.ai). Elle marche sur votre site.'); });
      if (longs.length) avertir(longs, imp, () => { document.title = av; }); else await imp();
    } catch (e) { annonce(e.message === 'introuvable' ? 'Un exercice n’existe plus dans son appli : remplacez-le.' : 'Le PDF n’a pas pu être préparé. Vérifiez la connexion, puis réessayez.'); }
    b.disabled = !menu.e.length;
  };
  if (p.every(estOuvert)) go(); else serrure(p, { suite: go });
};
$(`#vider${fin}`).onclick = () => { const av = jour[d]; jour[d] = vide(); change(); const z = $('#toast'); annonce(''); z.innerHTML = 'Menu vidé. <button type="button">Annuler</button>'; $('button', z).onclick = () => { jour[d] = av; change(); z.classList.remove('on'); }; };
}
function avertir(longs, oui, non) {
  const d = $('#serrure'), s = longs.length > 1;
  d.innerHTML = `<h2 id="serrt">Exercice${s ? 's' : ''} plus long${s ? 's' : ''} qu’une page</h2><p>Évaluation${s ? 's' : ''} ${longs.join(', ')} : même avec de petits documents, ${s ? 'ces exercices ne tiennent' : 'cet exercice ne tient'} pas sur une page A4. ${s ? 'Ils seront coupés' : 'Il sera coupé'} entre deux questions.</p><div class="actions"><button type="button" class="btn" data-o>Imprimer quand même</button><button type="button" class="btn clair" data-f>Annuler</button></div>`;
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
