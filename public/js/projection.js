// Projection au TNI : un écran par élément du menu, sans défilement.
import { esc, propre } from './valide.js';
import { ecrans, pistes, lireReglages, texteTache, lireForme, tache, MAX_TACHES } from './menu.js';
import { outilsTache, styleTache, pourCahier } from './taches.js';
import { teinte } from './catalogue.js';
import { Cadre, estOuvert, exercice, montrer, montrerMission, ranger } from './pont.js';
import { cleMissions } from './niveaux.js';
import { nomMission } from './missions.js';
import { poser, grossir, corps, questions as unites } from './fiche.js';
import { docsHtml, questionsHtml, aideHtml, nbQuestions, imagesPretes } from './rendu.js';
import { pageCahier, dateFr, PAPIERS, svg } from './seyes.js';
import { stylo, COULEURS, TRAITS } from './stylo.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const NOMS = { cahier: 'Évaluations', modelage: 'Modelage', apprendre: 'Leçon', classe: 'En classe', prof: 'Exercice', mission: 'Mission' };
const RAISONS = { mission: 'Cette mission n’existe plus. Remplacez-la dans le menu.', introuvable: 'Cet exercice n’existe plus dans l’appli. Remplacez-le dans le menu.', image: 'Un document de l’exercice ne s’est pas chargé.', muet: 'L’appli ne répond pas. Vérifiez la connexion internet.', forme: 'L’appli a envoyé un exercice illisible.' };

/** Les outils du stylo : modelage, et cahier des évaluations. */
const OUTILS = `${Object.entries(COULEURS).map(([n, c]) => `<button type="button" class="coul" data-c="${n}" style="--c:${c}" aria-label="Stylo ${n}" title="Stylo ${n}"></button>`).join('')}<span class="sep"></span>
        ${Object.entries(TRAITS).map(([n, w]) => `<button type="button" class="trait" data-w="${n}" aria-label="Trait ${n}" title="Trait ${n}"><i style="height:${3 + w * 6}px"></i></button>`).join('')}<span class="sep"></span>
        <button type="button" class="btn clair" data-o="gomme">Gomme</button><button type="button" class="btn clair" data-o="annuler">↶ Annuler</button><button type="button" class="btn clair" data-o="effacer">Tout effacer</button>`;
/** Projette le menu. ctx : { appliDe, titre(i), chapitre(i), formulaire(appli, onOk), onMission(i, changee), onFin, notes, niveau, onTaches, niveaux }
 *  niveaux : [{ id, nom, couleur }]. À partir de deux, chaque niveau a sa colonne, son cahier et ses propres boutons ‹ › ; ce qui est pour toute la classe a aussi les siens. */
export function projeter(menu, depart, ctx) {
  const z = $('#projection'), N = ctx.niveaux ?? [], C = { z, ctx, menu, outil: { couleur: 'bleu', trait: 'moyen', gomme: false } };
  const P = pistes(menu, N.map((n) => n.id)).map((p) => ({ ...p, ...(p.id === 'tous' ? { nom: 'Toute la classe', couleur: '#434b63' } : N.find((n) => n.id === p.id)) }));
  const plusieurs = C.plusieurs = P.length > 1, L = P.filter((p) => p.id !== 'tous'); // L : ce qui se met côte à côte
  let sortieVoulue = false, actif = null, grand = null; // actif : reçoit le clavier et les outils ; grand : occupe tout l'écran

  const outils = `<span class="ptaille" id="pta" hidden><button class="btn clair" data-z="-1" aria-label="Texte plus petit" title="Texte plus petit">A−</button><button class="btn clair" data-z="1" aria-label="Texte plus grand" title="Texte plus grand">A+</button></span>
      <button class="btn clair" id="pec" title="Écrire sur le cahier (E)" aria-label="Écrire sur le cahier" aria-pressed="false" hidden>✏️ <span>Écrire</span></button>
      <button class="btn clair" id="prg" title="Activité, niveaux, durée…" aria-label="Réglages" hidden>⚙ <span>Réglages</span></button>
      <button class="btn clair" id="pso" title="Sommaire (S)" aria-label="Sommaire">☰ <span>Sommaire</span></button>
      <button class="btn clair" id="pfs" title="Plein écran (F)" aria-label="Plein écran">⛶</button>
      <button class="btn clair" id="pqu" title="Revenir au menu (Échap)" aria-label="Menu">✕ <span>Menu</span></button>`;
  z.innerHTML = plusieurs ? `<div class="pistes">${P.map((p) => `<section class="piste" data-p="${p.id}" aria-label="${esc(p.nom)}" style="--n:${p.couleur}"><p class="pniv">${esc(p.nom)}</p><div class="scenes"></div></section>`).join('')}</div>
    <footer class="pbarre multi" id="pbarre" tabindex="-1">${L.length > 1 ? '<button class="btn clair" id="pcote" title="Voir les niveaux côte à côte" aria-label="Côte à côte">▥</button>' : ''}<div class="segs">${P.map((p) => `<div class="seg" data-p="${p.id}" style="--n:${p.couleur}"><button class="snom" title="Afficher ${esc(p.nom)}">${esc(p.id === 'tous' ? 'Tous' : p.nom)}</button><button class="btn sav" aria-label="${esc(p.nom)} : écran précédent" title="Écran précédent">‹</button><span class="pou"><b></b> <span></span></span><button class="btn sap" aria-label="${esc(p.nom)} : écran suivant" title="Écran suivant">›</button>${p.id !== 'tous' && L.length === 2 ? `<button class="btn sgr" aria-label="Agrandir ${esc(p.nom)}" title="Agrandir, ou revenir côte à côte" aria-pressed="false">⤢<span class="dit"> Agrandir</span></button>` : ''}</div>`).join('')}</div>${outils}</footer>`
    : `<div class="scenes" id="scenes"></div>
    <footer class="pbarre" id="pbarre" tabindex="-1"><button class="btn" id="pav" aria-label="Écran précédent" title="Écran précédent (←)">‹</button>
      <span class="pou"><b id="pno"></b> <span id="pti"></span></span>
      <button class="btn" id="pap" aria-label="Écran suivant" title="Écran suivant (→)">›</button>${outils}</footer>`;
  $('#toast').classList.remove('on');
  z.hidden = false; document.body.classList.add('en-projection');
  P.forEach((p) => { p.el = plusieurs ? $(`.piste[data-p="${p.id}"]`, z) : null; p.seg = plusieurs ? $(`.seg[data-p="${p.id}"]`, z) : null; p.zone = $('.scenes', p.el ?? z); });

  // ───── Loupe : un document en grand
  let loupe = null;
  C.agrandir = (im) => { if (!im) return; C.fermeLoupe(); loupe = document.createElement('button'); loupe.type = 'button'; loupe.className = 'loupe'; loupe.setAttribute('aria-label', 'Fermer le document agrandi'); loupe.append(Object.assign(new Image(), { src: im.src, alt: im.alt })); loupe.onclick = C.fermeLoupe; z.append(loupe); document.body.classList.add('en-loupe'); loupe.focus(); };
  C.fermeLoupe = () => { loupe?.remove(); loupe = null; document.body.classList.remove('en-loupe'); };

  // ───── Ce qui est affiché : un écran, les niveaux côte à côte, ou l'un d'eux en grand (les autres gardent leur place, en coulisse)
  const auClavier = () => $('#pbarre', z).focus({ preventScroll: true });
  function disposer() {
    if (!plusieurs) return;
    P.forEach((p) => {
      const k = L.indexOf(p), vu = grand ? grand === p : k >= 0;
      Object.assign(p.el.style, grand === p || k < 0 ? { left: '0', width: '100%' } : { left: `${k / L.length * 100}%`, width: `${100 / L.length}%` });
      p.el.classList.toggle('cachee', !vu); p.el.inert = !vu;
    });
    P.forEach((p) => p.ecran.ajuster()); C.maj();
  }
  const activer = (p) => { if (actif === p) return; actif = p; C.maj(); };
  const agrandirPiste = (p) => { actif = p ?? actif; grand = p; if (!grand && actif.id === 'tous') actif = L[0]; disposer(); };
  /** Afficher ce niveau : ce qui est commun occupe toujours tout l'écran, et un niveau remplace celui qui était en grand. */
  const montrerPiste = (p) => { actif = p; if (p.id === 'tous' || grand) grand = p; disposer(); };
  const choisirPiste = (p) => { if (L.length > 2) grand = p; montrerPiste(p); }; // à trois niveaux, un clic sur un nom l'ouvre en grand
  function aller(p, k) {
    if (k < 0 || k >= p.ecran.liste.length) return;
    // À trois niveaux ou plus, seuls les cahiers se lisent côte à côte : le reste s'ouvre en grand.
    if (plusieurs) { if (!grand && L.length > 2 && p.ecran.liste[k].type !== 'cahier') grand = p; montrerPiste(p); }
    p.ecran.aller(k);
  }
  C.actif = () => actif?.ecran;
  C.aller = (ecran, k) => aller(P.find((p) => p.ecran === ecran), k);
  C.maj = () => {
    if (!actif?.ecran) return;
    const { vue, liste, i } = actif.ecran;
    for (const p of P) {
      const E = p.ecran; if (!E || E.i < 0) continue;
      const [av, no, ti, ap] = plusieurs ? [$('.sav', p.seg), $('.pou b', p.seg), $('.pou span', p.seg), $('.sap', p.seg)] : [$('#pav', z), $('#pno', z), $('#pti', z), $('#pap', z)];
      no.textContent = `${E.i + 1} / ${E.liste.length}`; ti.textContent = E.nomDe(E.liste[E.i]); av.disabled = E.i === 0; ap.disabled = E.i === E.liste.length - 1;
      $$(`.somm[data-p="${p.id}"] button`, z).forEach((b, j) => (j === E.i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      if (plusieurs) { for (const e of [p.el, p.seg]) e.classList.toggle('actif', p === actif); p.seg.classList.toggle('conseil', !grand && !!E.vue?.serre?.()); $('.sgr', p.seg)?.setAttribute('aria-pressed', String(grand === p)); }
    }
    $('#pcote', z)?.setAttribute('aria-pressed', String(!grand));
    $('#pta', z).hidden = !actif.ecran.tailleReglable(); $('#prg', z).hidden = !vue?.regler; $('#pec', z).hidden = !vue?.ecrire; $('#pec', z).setAttribute('aria-pressed', String(!!vue?.ecrit?.()));
  };

  // ───── Commandes
  C.plein = () => { if (document.fullscreenElement) { sortieVoulue = true; document.exitFullscreen(); } else document.documentElement.requestFullscreen?.().catch(() => {}); };
  /** Échap : d'un niveau en grand, on revient aux niveaux côte à côte ; sinon, au menu. */
  C.echap = () => { if (plusieurs && grand && L.length > 1) { agrandirPiste(null); auClavier(); } else quitter(); };
  P.forEach((p) => { p.ecran = creerPiste(p, C); p.seg?.classList.toggle('seule', p.id === 'tous' && p.ecran.liste.length < 2); });
  /** Dans trois colonnes, les outils cacheraient le cahier : on l'ouvre en grand pour écrire. */
  const ecrire = () => { const v = actif.ecran.vue; if (!v?.ecrire) return; if (L.length > 2 && !grand && !v.ecrit()) agrandirPiste(actif); v.ecrire(); };
  z.insertAdjacentHTML('beforeend', `<dialog id="somm" aria-labelledby="somt"><h2 id="somt">Sommaire</h2>${P.map((p) => `${plusieurs ? `<h3><span class="niv" style="--n:${p.couleur}">${esc(p.nom)}</span></h3>` : ''}<ol class="somm" data-p="${p.id}">${p.ecran.liste.map((e, k) => `<li${e.i ? ` style="${teinte(ctx.appliDe(e.i.a ?? cleMissions(e.i.v)))}"` : ''}><button type="button" data-k="${k}">${esc(p.ecran.nomDe(e))}</button></li>`).join('')}</ol>`).join('')}<button class="btn clair" id="somf">Fermer</button></dialog>`);
  const somm = $('#somm', z), sommaire = () => { if (!somm.open) somm.showModal(); };
  somm.addEventListener('close', () => actif.ecran.vue?.focus?.());
  function touche(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || somm.open) return;
    if (e.key === 'Escape') { if (loupe) C.fermeLoupe(); else if (!document.fullscreenElement) C.echap(); return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, E = actif.ecran;
    if (loupe) { if (k === 'z') C.fermeLoupe(); return; }
    if ((k === ' ' || k === 'Enter') && e.target.closest?.('button')) return;
    if (k === 'e' && E.vue?.ecrire) { ecrire(); return; }
    if (E.vue?.touche?.(k)) { e.preventDefault(); return; }
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); aller(actif, E.i + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); aller(actif, E.i - 1); }
    else if (k === 's') sommaire(); else if (k === 'f') C.plein();
  }
  // Échap en plein écran est pris par le navigateur : la sortie du plein écran vaut Échap (sauf bouton ⛶, loupe ou sommaire).
  function ecranChange() { if (document.fullscreenElement) return; if (sortieVoulue) sortieVoulue = false; else if (loupe) C.fermeLoupe(); else if (!somm.open) C.echap(); }
  let t = 0; const taille = () => { clearTimeout(t); t = setTimeout(() => { P.forEach((p) => p.ecran.ajuster()); C.maj(); }, 80); };
  // Un clic dans une appli n'est pas visible d'ici : on regarde quel cadre a le clavier.
  const veille = plusieurs ? setInterval(() => { const f = document.activeElement; if (f?.tagName !== 'IFRAME') return; const p = P.find((x) => x.el.contains(f) || x.ecran.vue?.cadre?.() === f); if (p) activer(p); }, 250) : 0;
  function quitter() {
    clearInterval(veille); clearTimeout(t); document.removeEventListener('keydown', touche); document.removeEventListener('fullscreenchange', ecranChange); window.removeEventListener('resize', taille);
    P.forEach((p) => p.ecran.quitter()); C.fermeLoupe();
    z.innerHTML = ''; z.hidden = true; document.body.classList.remove('en-projection');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    ctx.onFin?.();
  }
  if (plusieurs) {
    if ($('#pcote', z)) $('#pcote', z).onclick = () => { agrandirPiste(null); auClavier(); };
    P.forEach((p) => {
      p.el.addEventListener('pointerdown', () => activer(p), true); p.el.addEventListener('focusin', () => activer(p));
      $('.snom', p.seg).onclick = () => { choisirPiste(p); auClavier(); }; $('.sav', p.seg).onclick = () => aller(p, p.ecran.i - 1); $('.sap', p.seg).onclick = () => aller(p, p.ecran.i + 1);
      const g = $('.sgr', p.seg); if (g) g.onclick = () => { if (grand === p) agrandirPiste(null); else agrandirPiste(p); actif = p; C.maj(); auClavier(); };
    });
  } else { $('#pav', z).onclick = () => aller(actif, actif.ecran.i - 1); $('#pap', z).onclick = () => aller(actif, actif.ecran.i + 1); }
  $('#pso', z).onclick = sommaire; $('#prg', z).onclick = () => actif.ecran.vue?.regler?.(); $('#pec', z).onclick = ecrire; $('#pfs', z).onclick = C.plein; $('#pqu', z).onclick = quitter; $('#somf', z).onclick = () => somm.close();
  $$('[data-z]', z).forEach((b) => { b.onclick = () => actif.ecran.grossir(Number(b.dataset.z)); });
  P.forEach((p) => $$(`.somm[data-p="${p.id}"] button`, z).forEach((b) => { b.onclick = () => { somm.close(); aller(p, Number(b.dataset.k)); }; }));
  document.addEventListener('keydown', touche); document.addEventListener('fullscreenchange', ecranChange); window.addEventListener('resize', taille);
  document.documentElement.requestFullscreen?.().catch(() => {});
  actif = L[0]; disposer(); P.forEach((p) => p.ecran.aller(p.id === 'tous' ? 0 : depart)); C.maj(); auClavier();
}

/** Les écrans d'une piste (tout le menu, ou celui d'un niveau), l'un après l'autre dans sa zone. C : ce que les pistes partagent. */
function creerPiste(p, C) {
  const { z, ctx, menu, outil } = C, liste = ecrans(p.menu), scenes = p.zone, notes = p.id ? (ctx.notes ??= {})[p.id] ??= {} : ctx.notes ??= {};
  const etats = liste.map(() => ({ vu: 0, corr: false, encre: { actes: [] }, feuilles: [{ actes: [], papier: 'seyes' }], feuille: 0, part: 50, rangs: 11, page: 0 }));
  let i = -1, vue = null;
  const nomDe = (e) => (e.type === 'cahier' ? `Évaluations du jour${e.sur > 1 ? ` (${e.no} / ${e.sur})` : ''}` : `${e.test ? `Positionnement · ${e.type === 'classe' ? 'QCM' : 'Exercice'}` : NOMS[e.type]} · ${e.type === 'mission' ? nomMission(e.i) : ctx.titre(e.i)}`);
  /** Largeur et hauteur dont dépend la taille des textes. */
  const dim = () => (C.plusieurs ? [scenes.clientWidth, scenes.clientHeight + 56] : [innerWidth, innerHeight]);
  const debout = () => (C.plusieurs ? scenes.clientHeight > scenes.clientWidth : innerHeight > innerWidth);
  const plein = () => C.plein(), agrandir = (im) => C.agrandir(im), loupes = (r) => $$('.docs img', r).forEach((im) => { im.onclick = () => agrandir(im); });

  // ───── Écrans
  const carte = (html) => `<div class="carte">${html}</div>`;
  function erreur(s, e, relancer) { s.innerHTML = carte(`<h2>Écran indisponible</h2><p>${RAISONS[e.message] ?? 'L’exercice n’a pas pu être ouvert.'}</p><button class="btn">Réessayer</button>`); $('button', s).onclick = relancer; }

  // Le cahier du jour. ✏️ Écrire : le stylo (gardé en mémoire seulement, ctx.notes) et des tâches au clavier (gardées dans le menu et dans le lien, menu.n).
  function cahier(s, e) {
    const E = notes[e.no] ??= { encre: { actes: [] }, ecrit: false, rangs: 0, large: 0 }, dernier = e.no === e.sur; // les tâches sont sur le dernier écran du cahier
    const taches = () => (dernier ? (menu.n ?? []).filter((t) => !p.id || t.v === p.id) : []);
    const evals = e.evals.map((x) => ({ no: x.n, texte: `${ctx.appliDe(x.a).nom} : ${ctx.chapitre(x)}` }));
    s.innerHTML = `<div class="cahpage"></div><canvas aria-label="Zone d’écriture"></canvas><div class="cahoutils" role="toolbar" aria-label="Écrire sur le cahier" hidden><div class="stylo">${OUTILS}</div>
      <form class="tache" ${dernier ? '' : 'hidden'}><input class="champ" maxlength="120" autocomplete="off" placeholder="Ajouter une tâche au clavier" aria-label="Ajouter une tâche au clavier"><button class="btn">Ajouter</button>${outilsTache(false)}</form><div class="taches"></div></div>`;
    const page = $('.cahpage', s), barre = $('.cahoutils', s), champ = $('input', s);
    const F = { souligne: false, saute: false }; let de = null; // la présentation choisie, et la tâche en train d'être modifiée
    const dessine = () => {
      const annote = E.ecrit || E.encre.actes.length; if (!E.encre.actes.length) E.rangs = E.large = 0; // avec des tracés, la page garde sa mise en page, même agrandie ou réduite
      const r = pageCahier(e.no === 1 ? dateFr() : '', evals, s.clientWidth / Math.max(1, s.clientHeight), esc, { taches: taches().map(pourCahier), ...(annote ? { reserve: 5, mini: E.rangs, large: E.large } : {}) });
      if (annote) { E.rangs = r.rangs; E.large = r.large; }
      page.innerHTML = r.svg; st.taille(s.clientWidth, s.clientHeight, s.clientHeight / r.haut);
    };
    const etat = () => {
      etatStylo(s, E.encre); barre.hidden = !E.ecrit; s.classList.toggle('ecrit', E.ecrit); C.maj();
      $('[data-o="effacer"]', s).disabled = !E.encre.actes.length;
      $$('[data-f]', s).forEach((b) => b.setAttribute('aria-pressed', String(F[b.dataset.f]))); $('form .btn', s).textContent = de ? 'Modifier' : 'Ajouter';
      $('.taches', s).innerHTML = taches().map((t, k) => `<span class="puce${t === de ? ' de' : ''}"><button type="button" data-k="${k}" style="${styleTache(t)}" title="Modifier" aria-label="Modifier la tâche ${esc(t.x)}">${esc(t.x)}</button><button type="button" data-r="${k}" aria-label="Retirer la tâche ${esc(t.x)}">✕</button></span>`).join('');
      $$('[data-k]', s).forEach((b) => { b.onclick = () => { de = taches()[Number(b.dataset.k)]; const f = lireForme(de.f); Object.assign(F, { souligne: f.souligne, saute: f.saute }); outil.couleur = f.couleur; outil.gomme = false; champ.value = de.x; etat(); champ.focus(); }; });
      $$('[data-r]', s).forEach((b) => { b.onclick = () => { const t = taches()[Number(b.dataset.r)]; menu.n.splice(menu.n.indexOf(t), 1); if (t === de) fini(); ctx.onTaches?.(); dessine(); etat(); champ.focus(); }; });
    };
    const st = stylo($('canvas', s), E.encre, outil, etat);
    brancherStylo(s, () => st, etat, () => {});
    const fini = () => { de = null; champ.value = ''; F.souligne = F.saute = false; };
    /** Remplace la tâche modifiée, à la même place : on voit tout de suite le résultat. */
    const remplace = (x) => { const t = tache(de.v, x, { couleur: outil.couleur, ...F }); menu.n[menu.n.indexOf(de)] = t; de = t; ctx.onTaches?.(); dessine(); etat(); };
    const forme = () => { if (de) remplace(de.x); else etat(); if (de || champ.value) champ.focus(); };
    $$('.coul', s).forEach((b) => b.addEventListener('click', forme)); // la couleur du stylo est aussi celle du clavier
    $$('[data-f]', s).forEach((b) => { b.onclick = () => { F[b.dataset.f] = !F[b.dataset.f]; forme(); champ.focus(); }; });
    $('form', s).onsubmit = (x) => { x.preventDefault(); const t = texteTache(champ.value), v = p.id || (ctx.niveau ?? 'cm2'); if (!t) return; if (de) { remplace(t); fini(); etat(); return; } if ((menu.n ?? []).filter((y) => y.v === v).length >= MAX_TACHES) return; (menu.n ??= []).push(tache(v, t, { couleur: outil.couleur, ...F })); ctx.onTaches?.(); champ.value = ''; F.saute = false; dessine(); etat(); };
    champ.onkeydown = (x) => { if (x.key === 'Escape') { x.stopPropagation(); if (de) { fini(); etat(); return; } $('#pbarre', z).focus({ preventScroll: true }); } };
    const basculer = () => { E.ecrit = !E.ecrit; dessine(); etat(); $('#pbarre', z).focus({ preventScroll: true }); };
    etat(); document.fonts.load("400 40px 'Playwrite FR Moderne'").then(dessine, dessine);
    return { ajuste: dessine, ecrire: basculer, ecrit: () => E.ecrit };
  }
  function etatStylo(s, encre) {
    $$('.coul', s).forEach((b) => b.setAttribute('aria-pressed', String(!outil.gomme && b.dataset.c === outil.couleur)));
    $$('.trait', s).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === outil.trait)));
    $('[data-o="gomme"]', s).setAttribute('aria-pressed', String(outil.gomme)); $('[data-o="annuler"]', s).disabled = !encre.actes.length;
  }
  /** Couleurs, traits, gomme, annuler, effacer. autre(o) : ce que l'écran ajoute. */
  function brancherStylo(s, st, etat, autre) {
    $$('.coul', s).forEach((b) => { b.onclick = () => { outil.couleur = b.dataset.c; outil.gomme = false; etat(); }; });
    $$('.trait', s).forEach((b) => { b.onclick = () => { outil.trait = b.dataset.w; etat(); }; });
    $$('[data-o]', s).forEach((b) => { b.onclick = () => { const o = b.dataset.o; if (o === 'gomme') outil.gomme = !outil.gomme; else if (o === 'annuler') st().annuler(); else if (o === 'effacer') st().effacer(); autre(o); etat(); }; });
  }

  /** Attend l'exercice ; si l'appli est verrouillée, demande son mot de passe ici. */
  function avecExercice(s, it, suite) {
    let vif = true;
    const go = async () => {
      const a = ctx.appliDe(it.a);
      if (!a.url) { erreur(s, new Error('introuvable'), go); return; } // appli absente du catalogue
      if (!estOuvert(it.a)) { s.innerHTML = carte(`<h2>🔒 ${esc(a.nom)}</h2><p>Cet écran vient de l’espace enseignant.</p>`); $('.carte', s).append(ctx.formulaire(a, () => vif && go())); return; }
      s.innerHTML = '<p class="charge">Ouverture de l’exercice…</p>';
      try { const ex = await exercice(it.a, it.n); if (vif) suite(ex); } catch (e) { if (vif) erreur(s, e, go); }
    };
    go();
    return () => { vif = false; };
  }

  // Exercice du manuel : document(s) d'un côté, questions une par une de l'autre.
  function prof(s, it, E) {
    if (ctx.appliDe(it.a).projection) return parAppli(s, it);
    let ex = null;
    const v = { touche(k) {
      if (!ex) return false;
      const n = nbQuestions(ex);
      if (k === ' ' || k === 'Enter') { if (E.vu < n) E.vu++; else return false; }
      else if (k === 'a') E.vu = n;
      else if (k === 'c') { E.corr = !E.corr; if (E.corr && !E.vu) E.vu = n; }
      else if (k === 'z') { agrandir($('.docs img', s)); return true; }
      else if (k === 'ArrowUp' || k === 'ArrowDown') { E.page = Math.max(0, Math.min(parts.length - 1, E.page + (k === 'ArrowUp' ? -1 : 1))); ajuste(); return true; }
      else return false;
      dessine(); return true;
    }, ajuste: () => ex && ajuste() };
    // Les questions affichées, partagées en parties si le texte devenait trop petit pour être lu de loin.
    let parts = [], vuAvant = -1;
    const questions = (p) => `<p class="sf"><b>${esc(ex.n)}</b> ${esc(ex.titre)}</p><p class="cons">${propre(ex.consigne)}</p>${questionsHtml(ex, { de: p.de, a: p.a, corr: E.corr })}${p.a >= nbQuestions(ex) ? aideHtml(ex) : ''}`;
    const dessine = () => {
      const n = nbQuestions(ex), tout = E.vu >= n;
      s.innerHTML = `<div class="exo"><div class="corps${ex.docs.length ? '' : ' sansdoc'}"><section class="docs n${ex.docs.length}">${docsHtml(ex)}</section><section class="quest" aria-live="polite"><div class="qin"></div></section></div>
        <div class="outils"><span class="parties" hidden><button class="btn clair" data-t="ArrowUp" aria-label="Questions précédentes">▲</button><span></span><button class="btn clair" data-t="ArrowDown" aria-label="Questions suivantes">▼</button></span>
          <button class="btn" data-t=" " ${tout ? 'disabled' : ''}>${tout ? 'Tout est affiché' : `Question ${E.vu + 1} / ${n}`} <kbd>Espace</kbd></button>
          <button class="btn clair" data-t="a" ${tout ? 'disabled' : ''}>Tout afficher <kbd>A</kbd></button><button class="btn clair" data-t="c" aria-pressed="${E.corr}">${E.corr ? 'Masquer la correction' : '✔ Correction'} <kbd>C</kbd></button>
          ${ex.docs.length ? '<button class="btn clair" data-t="z">🔍 Agrandir <kbd>Z</kbd></button>' : ''}</div></div>`;
      $$('[data-t]', s).forEach((b) => { b.onclick = () => { v.touche(b.dataset.t); }; });
      loupes(s); ajuste();
    };
    // Un seul document : l'image remplit sa colonne, sa légende juste dessous.
    const cadrer = () => { const d = $('.docs.n1', s), im = d && $('img', d); if (!im?.naturalWidth || innerWidth < 700) return; const h = d.clientHeight - $('figcaption', d).offsetHeight - 10; im.style.width = `${Math.min(d.clientWidth, h * im.naturalWidth / im.naturalHeight)}px`; };
    const ajuste = () => { repartir(); cadrer(); };
    const repartir = () => {
      const c = $('.corps', s), q = $('.quest', s), qi = $('.qin', s); if (!q) return;
      const bouge = E.vu !== vuAvant; vuAvant = E.vu;
      const montre = (p) => { qi.innerHTML = questions(p); };
      if (innerWidth < 700) { qi.style.fontSize = ''; montre({ de: 0, a: E.vu }); return; }
      const H = dim()[1], grand = Math.min(H * 0.068, dim()[0] * 0.042), petit = Math.max(16, Math.min(H * 0.031, dim()[0] * 0.024));
      const tient = (f) => { qi.style.fontSize = `${f}px`; return q.scrollHeight <= q.clientHeight + 1 && q.scrollWidth <= q.clientWidth + 1; };
      /** Plus grande taille qui tient entre « bas » et « grand » ; 0 si même « bas » ne tient pas. */
      const taille = (bas) => { if (!tient(bas)) return 0; let a = bas, b = grand; if (tient(b)) return b; while (b - a > 0.5) { const m = (a + b) / 2; if (tient(m)) a = m; else b = m; } return a; };
      // Trois partages de l'écran : on donne plus de place au texte seulement s'il y gagne nettement.
      const choisir = () => { let mieux = { f: 0, k: 1 }; for (const k of ex.docs.length ? [1, 2, 3] : [1]) { c.dataset.p = k; const f = taille(petit); if (f > mieux.f * 1.12) mieux = { f, k }; } c.dataset.p = mieux.k; return mieux.f; };
      montre({ de: 0, a: E.vu }); let f = choisir();
      if (f) parts = [{ de: 0, a: E.vu }];
      else {
        c.dataset.p = 3; parts = [];
        for (let de = 0; de < E.vu;) { let a = E.vu; montre({ de, a }); while (a > de + 1 && !tient(petit)) montre({ de, a: --a }); parts.push({ de, a }); de = a; }
      }
      if (bouge || E.page >= parts.length) E.page = parts.length - 1; // une nouvelle question : on montre la dernière partie
      if (parts.length > 1) { montre(parts[E.page]); f = taille(petit) || taille(16) || taille(11); }
      if (!f) f = 11; qi.style.fontSize = `${f}px`;
      const z2 = $('.parties', s); z2.hidden = parts.length < 2; $('span', z2).textContent = `Partie ${E.page + 1} / ${parts.length}`;
      $('[data-t="ArrowUp"]', z2).disabled = E.page < 1; $('[data-t="ArrowDown"]', z2).disabled = E.page >= parts.length - 1;
    };
    v.quitte = avecExercice(s, it, (x) => { ex = x; dessine(); imagesPretes(s).then(ajuste); });
    return v;
  }

  // Exercice projeté par l'appli elle-même (figures, opérations posées, instruments…) : son cadre déjà déverrouillé passe devant.
  function parAppli(s, it, { cle = it.a, lancer = (crochets) => montrer(it.a, it.n, crochets), mode = 'prof', fin = ['Exercice terminé', 'Revoir l’exercice'], absent = 'introuvable' } = {}) {
    const a = ctx.appliDe(cle); let c = null, vif = true, pris = false; // pris : un autre écran a eu besoin du même cadre ; il reviendra quand celui-ci sera de nouveau visible
    const place = () => { if (pris && !s.closest('.cachee')) { pris = false; go(); } if (!c) return; const b = s.getBoundingClientRect(); cadrer(c.f, mode, b.width, b.height); if (C.plusieurs) Object.assign(c.f.style, { left: `${b.left}px`, top: `${b.top}px`, visibility: getComputedStyle(s).visibility }); };
    const go = async () => {
      if (!a.url) { erreur(s, new Error(absent), go); return; } // appli absente du catalogue
      if (!estOuvert(cle)) { s.innerHTML = carte(`<h2>🔒 ${esc(a.nom)}</h2><p>Cet écran vient de l’espace enseignant.</p>`); $('.carte', s).append(ctx.formulaire(a, () => vif && go())); return; }
      s.innerHTML = '<p class="charge">Ouverture…</p>';
      try {
        const x = await lancer({ onPris: () => { c = null; pris = true; }, onPlein: plein, onTouche: (t) => (t === 'quitter' ? C.echap() : C.aller(moi, i + (t === 'apres' ? 1 : -1))), onFini: () => vif && fini() });
        if (pris) return; // pris entre-temps par un autre écran : le cadre n'est plus à nous
        if (!vif) { ranger(x); return; }
        c = x; place(); c.f.classList.add('devant'); s.innerHTML = ''; C.maj(); if (C.actif() === moi && !s.closest('.cachee')) c.f.focus(); // celui qui finit de charger en dernier ne prend pas le clavier d'un autre niveau
      } catch (e) { if (vif) erreur(s, e.message === 'introuvable' ? new Error(absent) : e, go); }
    };
    const fini = () => { ranger(c); c = null; s.innerHTML = carte(`<h2>${fin[0]}</h2><div class="actions"><button class="btn clair" data-f="re">↺ ${fin[1]}</button>${i < liste.length - 1 ? '<button class="btn" data-f="su">Écran suivant ›</button>' : ''}</div>`); $('[data-f="re"]', s).onclick = go; const su = $('[data-f="su"]', s); if (su) su.onclick = () => C.aller(moi, i + 1); $('#pbarre', z).focus({ preventScroll: true }); };
    go();
    return { ajuste: place, cadre: () => c?.f, focus: () => c?.f.focus(), quitte() { vif = false; if (c) ranger(c); c = null; } };
  }

  // Mission : l'écran est dessiné par le module Missions (phrases, document, minuteur, séances). E garde ce qui a été changé au tableau, pour le retrouver en revenant sur cet écran.
  function mission(s, it, E) {
    E.m ??= { ...it };
    const v = parAppli(s, it, { cle: cleMissions(it.v), mode: 'mission', fin: ['Mission rangée', 'Revoir la mission'], absent: 'mission',
      lancer: async (crochets) => { const { cadre, doc } = await montrerMission(cleMissions(it.v), E.m, { ...crochets, onSeance: ({ seance, niveaux }) => { E.m = { ...E.m, s: seance, n: niveaux }; Object.assign(it, { s: seance, n: niveaux }); ctx.onMission?.(E.m, true); C.maj(); } }); E.m.d = doc; ctx.onMission?.(E.m, false); return cadre; } }); // it : le menu suit ce qui est changé au tableau
    v.serre = () => !!v.cadre() && E.m.n.length === 3 && s.clientWidth < 700; // trois niveaux de mission dans une petite colonne : on conseille d'agrandir
    return v;
  }

  // Modelage : l'exercice à gauche, un cahier à droite avec un stylo. E.feuilles : les pages du cahier, chacune avec son papier et ses tracés.
  function modelage(s, it, E) {
    let ex = null, st = null, pages = [];
    s.innerHTML = `<div class="mod" style="--g:${E.part}%"><section class="mex"><p class="charge">Ouverture…</p></section><div class="poignee" role="separator" tabindex="0" aria-label="Largeur de l’exercice" aria-orientation="vertical" aria-valuemin="25" aria-valuemax="70" aria-valuenow="${E.part}" title="Faire glisser pour partager l’écran"></div>
      <section class="mcah"><div class="stylo" role="toolbar" aria-label="Stylo">
        ${OUTILS}<span class="sep"></span>
        <button type="button" class="btn clair" data-o="moins" aria-label="Carreaux plus petits" title="Carreaux plus petits">▦−</button><button type="button" class="btn clair" data-o="plus" aria-label="Carreaux plus grands" title="Carreaux plus grands">▦+</button><span class="sep"></span>
        <label class="papier"><select title="Papier de cette page" class="champ" aria-label="Papier de cette page">${Object.entries(PAPIERS).map(([k, p]) => `<option value="${k}">${p.nom}</option>`).join('')}</select></label>
        <span class="tourne" role="group" aria-label="Pages du cahier"><button type="button" class="btn clair" data-tp="-1" aria-label="Page précédente du cahier" title="Page précédente">◀</button><output aria-live="polite"></output><button type="button" class="btn" data-tp="1"></button></span></div>
        <div class="feuillet"><div class="fond"></div><canvas aria-label="Zone d’écriture"></canvas></div></section></div>`;
    const mod = $('.mod', s), mex = $('.mex', s), fe = $('.feuillet', s);
    const etatOutils = () => {
      etatStylo(s, E.encre);
      $('[data-o="moins"]', s).disabled = E.rangs >= 18; $('[data-o="plus"]', s).disabled = E.rangs <= 6;
      const n = E.feuilles.length, der = E.feuille === n - 1, su = $('[data-tp="1"]', s);
      $('.papier select', s).value = E.feuilles[E.feuille].papier; $('.tourne output', s).textContent = `${E.feuille + 1} / ${n}`; $('[data-tp="-1"]', s).disabled = !E.feuille;
      su.textContent = der ? '+ Page' : '▶'; su.title = der ? 'Tourner la page : une page neuve' : 'Page suivante'; su.setAttribute('aria-label', der ? 'Tourner la page : une page neuve' : 'Page suivante du cahier'); su.disabled = der && n >= 30;
    };
    st = stylo($('canvas', s), E.encre, outil, etatOutils);
    const papier = () => { const w = fe.clientWidth, h = fe.clientHeight; if (!w || !h) return; const mm = h / (E.rangs * 8); $('.fond', s).innerHTML = svg(w / mm, h / mm, PAPIERS[E.feuilles[E.feuille].papier].dessin(w / mm, h / mm), 'vierge'); st.taille(w, h, mm); };
    /** Tourner la page : le stylo écrit toujours dans E.encre.actes, qui devient la liste de tracés de cette page. */
    const tourner = (d) => {
      const k = E.feuille + d; if (k < 0) return;
      if (k === E.feuilles.length) E.feuilles.push({ actes: [], papier: E.feuilles[E.feuille].papier }); // une page neuve, avec le même papier
      else if (d < 0 && E.feuille === E.feuilles.length - 1 && !E.encre.actes.length) E.feuilles.pop(); // une dernière page restée vide disparaît
      E.feuille = k; E.encre.actes = E.feuilles[k].actes; papier(); etatOutils();
    };
    $$('[data-tp]', s).forEach((b) => { b.onclick = () => { tourner(Number(b.dataset.tp)); $('#pbarre', z).focus({ preventScroll: true }); }; });
    $('.papier select', s).onchange = (e) => { E.feuilles[E.feuille].papier = e.target.value; papier(); $('#pbarre', z).focus({ preventScroll: true }); };
    E.encre.actes = E.feuilles[E.feuille].actes;
    brancherStylo(s, () => st, etatOutils, (o) => { if (o === 'moins' || o === 'plus') { E.rangs += o === 'moins' ? 1 : -1; papier(); } });

    // Mise en page de l'exercice : tout sur une vue si c'est lisible, sinon des vues successives (jamais de défilement).
    const vueHtml = (p) => `${p.tete ? `<p class="sf"><b>${esc(ex.n)}</b> ${esc(ex.titre)}</p><p class="cons">${propre(ex.consigne)}</p>` : ''}${p.docs ? `<div class="docs n${ex.docs.length}">${docsHtml(ex)}</div>` : ''}${p.a > p.de ? `<div class="qs">${questionsHtml(ex, { de: p.de, a: p.a })}</div>` : ''}${p.fin ? aideHtml(ex) : ''}`;
    const montre = () => {
      E.page = Math.min(E.page, pages.length - 1); const p = pages[E.page];
      mex.innerHTML = `<div class="mvue" style="font-size:${p.f}px">${vueHtml(p)}</div>${pages.length > 1 ? `<div class="mnav"><button class="btn clair" data-p="-1" ${E.page ? '' : 'disabled'} aria-label="Partie précédente de l’exercice">▲</button><span>Partie ${E.page + 1} / ${pages.length}</span><button class="btn clair" data-p="1" ${E.page < pages.length - 1 ? '' : 'disabled'} aria-label="Partie suivante de l’exercice">▼</button></div>` : ''}`;
      $$('[data-p]', mex).forEach((b) => { b.onclick = () => { E.page += Number(b.dataset.p); montre(); }; }); loupes(mex);
    };
    // Fiche dessinée par l'appli : la plus grande possible ; trop petite pour être lue, elle est partagée en parties.
    let fz = null;
    const paginerFiche = () => {
      mex.innerHTML = `<div class="mfiche"><p class="sf"><b>${esc(ex.n)}</b> ${esc(ctx.appliDe(it.a).nom)}</p><div class="fiche"></div></div>`;
      const h = $('.fiche', mex), sf = $('.sf', mex); fz = poser(h, ex.fiche);
      const dispo = mex.clientHeight - 34 - sf.offsetHeight, base = corps(fz), U = unites(fz), sup = [...fz.querySelectorAll('.xex > *')].filter((e) => !e.matches('.xh, .xcons, .xcons ~ .xcons') && !U.some((u) => e.contains(u) || u === e));
      const grand = Math.max(1, Math.min(dim()[1] * 0.05, mex.clientWidth * 0.06) / base), lisible = Math.max(16, Math.min(dim()[1] * 0.024, mex.clientWidth * 0.032)) / base;
      const tient = (k, reserve = 0) => { grossir(fz, k); return h.getBoundingClientRect().height <= dispo - reserve && fz.scrollWidth <= fz.clientWidth + 2; };
      const mieux = (bas, haut, reserve) => { if (!tient(bas, reserve)) return 0; let a = bas, b = haut; if (tient(b, reserve)) return b; while (b - a > 0.02) { const m = (a + b) / 2; if (tient(m, reserve)) a = m; else b = m; } return a; };
      const voir = (p) => { sup.forEach((e) => e.classList.toggle('cache', !p.sup)); U.forEach((u, k) => u.classList.toggle('cache', k < p.de || k >= p.a)); };
      const finir = () => {
        E.page = Math.min(E.page, pages.length - 1); const p = pages[E.page]; voir(p); grossir(fz, p.k); $('.mnav', mex)?.remove();
        if (pages.length < 2) return;
        mex.insertAdjacentHTML('beforeend', `<div class="mnav"><button class="btn clair" data-p="-1" ${E.page ? '' : 'disabled'} aria-label="Partie précédente de l’exercice">▲</button><span>Partie ${E.page + 1} / ${pages.length}</span><button class="btn clair" data-p="1" ${E.page < pages.length - 1 ? '' : 'disabled'} aria-label="Partie suivante de l’exercice">▼</button></div>`);
        $$('[data-p]', mex).forEach((b) => { b.onclick = () => { E.page += Number(b.dataset.p); finir(); }; });
      };
      if (innerWidth < 700) { pages = [{ sup: 1, de: 0, a: U.length, k: Math.max(1, 16 / base) }]; finir(); return; }
      const tout = { sup: 1, de: 0, a: U.length };
      // Avec des figures : on compare les questions côte à côte et l'une sous l'autre, et on garde ce qui montre les figures en plus grand.
      const figures = () => [...fz.querySelectorAll('.xex svg, .xex img')].reduce((s, e) => { const b = e.getBoundingClientRect(); return s + b.width * b.height; }, 0);
      let k = mieux(lisible, grand, 0);
      if (figures()) {
        let best = null;
        for (const pile of [false, true]) { fz.classList.toggle('empile', pile); for (let q = lisible; q <= grand + 0.001; q += (grand - lisible) / 12 || 1) if (tient(q)) { const v = figures() * q ** 0.7; if (!best || v > best.v * 1.02) best = { v, q, pile }; } }
        fz.classList.toggle('empile', !!best?.pile); k = best?.q ?? 0;
        if (!best) fz.classList.add('empile');
      }
      if (k || !U.length || (U.length === 1 && !sup.length)) { pages = [{ ...tout, k: k || mieux(0.2, lisible, 0) || 0.2 }]; finir(); return; }
      const R = 64; pages = [];
      if (sup.length) { const p = { sup: 1, de: 0, a: 0 }; voir(p); pages.push({ ...p, k: mieux(0.2, grand, R) || 0.2 }); }
      for (let de = 0; de < U.length;) { let a = U.length; voir({ sup: 0, de, a }); while (a > de + 1 && !tient(lisible, R)) voir({ sup: 0, de, a: --a }); pages.push({ sup: 0, de, a, k: mieux(Math.min(lisible, 0.2), grand, R) || 0.2 }); de = a; }
      finir();
    };
    const paginer = () => {
      if (!ex) return;
      if (ex.fiche) { paginerFiche(); return; }
      const n = nbQuestions(ex), H = mex.clientHeight - (parseFloat(getComputedStyle(mex).paddingTop) || 0) * 2, L = mex.clientWidth, haut = Math.min(dim()[1] * 0.06, L * 0.07), lisible = Math.max(16, Math.min(dim()[1] * 0.027, L * 0.036));
      if (innerWidth < 700) { pages = [{ tete: 1, docs: 1, de: 0, a: n, fin: 1, f: 18 }]; montre(); return; }
      const jauge = (p, f, reserve) => { mex.innerHTML = `<div class="mvue jauge" style="font-size:${f}px">${vueHtml({ ...p, docs: 0 })}</div>`; const v = mex.firstChild; return v.scrollHeight + reserve <= H && v.scrollWidth <= v.clientWidth + 1; };
      const doc = ex.docs.length ? H * 0.42 : 0, tout = { tete: 1, docs: !!ex.docs.length, de: 0, a: n, fin: 1 };
      for (let f = haut; f >= lisible; f -= 0.5) if (jauge(tout, f, doc)) { pages = [{ ...tout, f }]; montre(); return; }
      const R = 64; pages = ex.docs.length ? [{ tete: 1, docs: 1, de: 0, a: 0, f: Math.min(haut, lisible * 1.3) }] : [];
      for (let de = 0; de < n;) {
        const tete = !pages.length; let f = lisible * 1.12, a = n;
        while (a > de + 1 && !jauge({ tete, de, a, fin: a === n }, f, R)) a--;
        while (f > 11 && !jauge({ tete, de, a, fin: a === n }, f, R)) f--;
        while (f < haut && jauge({ tete, de, a, fin: a === n }, f + 0.5, R)) f += 0.5;
        pages.push({ tete, de, a, fin: a === n, f }); de = a;
      }
      montre();
    };
    const ajuste = () => { papier(); paginer(); };
    const po = $('.poignee', s), part = (g) => { E.part = Math.round(Math.min(70, Math.max(25, g))); mod.style.setProperty('--g', `${E.part}%`); po.setAttribute('aria-valuenow', E.part); ajuste(); };
    po.onpointerdown = (e) => { po.setPointerCapture(e.pointerId); po.onpointermove = (m) => { const b = mod.getBoundingClientRect(); part(debout() ? (m.clientY - b.top) / b.height * 100 : (m.clientX - b.left) / b.width * 100); }; };
    po.onpointerup = po.onpointercancel = () => { po.onpointermove = null; $('#pbarre', z).focus({ preventScroll: true }); }; // les flèches changent de nouveau d'écran
    po.onkeydown = (e) => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); part(E.part + d); } };
    etatOutils(); papier();
    const quitte = avecExercice(mex, it, (x) => { ex = x; paginer(); if (x.fiche) imagesPretes($('.fiche', mex).shadowRoot).then(() => mex.isConnected && paginer()); });
    return { ajuste, quitte, touche(k) { if (k === 'z' && ex) { agrandir($('.docs img', s)); return true; } if (k === 'ArrowUp' || k === 'ArrowDown') { $(`[data-p="${k === 'ArrowUp' ? -1 : 1}"]`, mex)?.click(); return true; } return false; } };
  }

  // La leçon est affichée agrandie : l'appli se croit sur un écran plus petit, et ses textes se lisent de loin.
  // « En classe » ajuste déjà ses textes à l'écran : l'agrandir les ferait rapetisser. A− / A+ règlent les deux.
  const LARGEUR = { apprendre: 960, classe: 1e4, prof: 1e4 }, reglage = { apprendre: 0, classe: 0, prof: 0 };
  function cadrer(f, mode, W, H) {
    if (mode === 'mission') { f.style.cssText = `width:${W}px;height:${H}px`; return; } // le module Missions ajuste lui-même ses textes à la place qu'il a
    // dans une colonne, la leçon est agrandie davantage : elle s'y afficherait sinon en tout petit
    const k = C.plusieurs && mode === 'apprendre' && W < 1100 ? Math.max(1.25, Math.min(W / 640, H / 560)) : Math.max(1, Math.min(W / LARGEUR[mode], H / 560)), z = innerWidth < 700 ? 1 : Math.max(0.6, Math.min(3, k * 1.12 ** reglage[mode]));
    f.style.cssText = `width:${W / z}px;height:${H / z}px;transform:scale(${z});transform-origin:0 0`;
  }
  function agrandie(s, mode) {
    const f = $('iframe', s); if (!f) return;
    cadrer(f, mode, s.clientWidth, s.clientHeight);
  }
  // Leçon et « En classe » : l'appli elle-même, ouverte sur la notion.
  function appli(s, it, mode) {
    const a = ctx.appliDe(it.a);
    if (!a.url) { erreur(s, new Error('notion'), () => { s.innerHTML = ''; vue = ecransVus[i] = appli(s, it, mode); }); return {}; }
    if (!a.pont) { // appli sans « mode prof » : son écran de choix, la notion déjà cochée
      const f = Object.assign(document.createElement('iframe'), { title: nomDe({ type: mode, i: it }), allow: 'autoplay; screen-wake-lock; clipboard-write', src: `${a.url}#${mode}?n=${encodeURIComponent(it.c)}` });
      s.append(f); agrandie(s, mode); return { ajuste: () => agrandie(s, mode) };
    }
    s.innerHTML = '<p class="charge">Ouverture de l’appli…</p>';
    const fini = () => {
      if ($('.fini', s)) return;
      const d = document.createElement('div'); d.className = 'fini';
      d.innerHTML = `<span>Activité terminée.</span><button class="btn clair" data-f="re">↺ Recommencer</button>${i < liste.length - 1 ? '<button class="btn" data-f="su">Écran suivant ›</button>' : ''}`;
      s.append(d); $('[data-f="re"]', d).onclick = () => { c.fermer(); s.innerHTML = ''; vue = ecransVus[i] = appli(s, it, mode); }; const su = $('[data-f="su"]', d); if (su) su.onclick = () => C.aller(moi, i + 1);
    };
    const c = new Cadre(a, { zone: s, titre: nomDe({ type: mode, i: it }), onFini: fini, onPlein: plein });
    agrandie(s, mode);
    (async () => {
      try { await c.demander('bonjour', {}, 8000); const reglages = mode === 'classe' && it.r ? lireReglages(it.r) : null; const r = await c.demander('ouvrir', { mode, chapitre: it.c, ...(reglages ? { reglages: { prefs: reglages.prefs, adresse: reglages.adresse } } : {}) }); $('.charge', s)?.remove(); if (!r.ok && r.raison === 'introuvable') throw new Error('introuvable'); }
      catch (e) { if (s.isConnected && c.f.isConnected) { c.fermer(); erreur(s, new Error(e.message === 'introuvable' ? 'notion' : 'muet'), () => { s.innerHTML = ''; vue = ecransVus[i] = appli(s, it, mode); }); } }
    })();
    // ⚙ pendant la projection : l'écran de réglages de l'appli, avec son bouton « Lancer ». Le menu n'est pas modifié.
    const regler = mode === 'classe' && a.reglable ? () => { $('.fini', s)?.remove(); const r = it.r ? lireReglages(it.r) : null; c.demander('regler', { chapitre: it.c, direct: true, ...(r ? { reglages: { prefs: r.prefs, adresse: r.adresse } } : {}) }).catch(() => {}); } : null;
    return { ajuste: () => agrandie(s, mode), quitte: () => c.fermer(), regler };
  }
  RAISONS.notion = 'Ce chapitre n’existe plus dans l’appli.';

  // ───── Navigation. La leçon garde sa place quand on change d'écran ; les autres écrans se redessinent.
  const ecransVus = {};
  function aller(k) {
    if (k < 0 || k >= liste.length || k === i) return;
    C.fermeLoupe();
    if (i >= 0) { const s = $(`[data-s="${i}"]`, scenes); if (liste[i].type === 'apprendre') s.hidden = true; else { vue?.quitte?.(); s.remove(); delete ecransVus[i]; } }
    i = k; const e = liste[i]; ctx.onEcran?.(i);
    let s = $(`[data-s="${i}"]`, scenes);
    if (s) { s.hidden = false; vue = ecransVus[i]; vue.ajuste?.(); } else {
      s = document.createElement('div'); s.className = `scene s-${e.type}`; s.dataset.s = i; scenes.append(s);
      vue = ecransVus[i] = e.type === 'cahier' ? cahier(s, e) : e.type === 'modelage' ? modelage(s, e.i, etats[i]) : e.type === 'prof' ? prof(s, e.i, etats[i]) : e.type === 'mission' ? mission(s, e.i, etats[i]) : appli(s, e.i, e.type);
    }
    C.maj(); $('#pbarre', z).focus({ preventScroll: true });
  }
  const moi = {
    liste, nomDe, aller, get i() { return i; }, get vue() { return vue; },
    ajuster() { if (C.plusieurs) scenes.classList.toggle('debout', debout()); vue?.ajuste?.(); },
    tailleReglable: () => i >= 0 && liste[i].type in LARGEUR && (liste[i].type !== 'prof' || !!ctx.appliDe(liste[i].i.a).projection),
    grossir(d) { const m = liste[i].type; reglage[m] = Math.max(-6, Math.min(6, reglage[m] + d)); vue?.ajuste?.(); },
    quitter: () => Object.values(ecransVus).forEach((v) => v.quitte?.()),
  };
  return moi;
}
