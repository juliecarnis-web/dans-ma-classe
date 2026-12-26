// Projection au TNI : un écran par élément du menu, sans défilement.
import { esc, propre } from './valide.js';
import { ecrans, lireReglages } from './menu.js';
import { teinte } from './catalogue.js';
import { Cadre, estOuvert, exercice, montrer, ranger } from './pont.js';
import { poser, grossir, corps, questions as unites } from './fiche.js';
import { docsHtml, questionsHtml, aideHtml, nbQuestions, imagesPretes } from './rendu.js';
import { pageCahier, dateFr, lignes, svg } from './seyes.js';
import { stylo, COULEURS, TRAITS } from './stylo.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const NOMS = { cahier: 'Évaluations', modelage: 'Modelage', apprendre: 'Leçon', classe: 'En classe', prof: 'Exercice' };
const RAISONS = { introuvable: 'Cet exercice n’existe plus dans l’appli. Remplacez-le dans le menu.', image: 'Un document de l’exercice ne s’est pas chargé.', muet: 'L’appli ne répond pas. Vérifiez la connexion internet.', forme: 'L’appli a envoyé un exercice illisible.' };

/** ctx : { appliDe, titre(i), formulaire(appli, onOk), onFin } */
export function projeter(menu, depart, ctx) {
  const liste = ecrans(menu), z = $('#projection');
  const etats = liste.map(() => ({ vu: 0, corr: false, encre: { actes: [] }, part: 50, rangs: 11, page: 0 }));
  const outil = { couleur: 'bleu', trait: 'moyen', gomme: false };
  let i = -1, vue = null, sortieVoulue = false;
  const nomDe = (e) => (e.type === 'cahier' ? `Évaluations du jour${e.sur > 1 ? ` (${e.no} / ${e.sur})` : ''}` : `${NOMS[e.type]} · ${ctx.titre(e.i)}`);

  z.innerHTML = `<div class="scenes" id="scenes"></div>
    <footer class="pbarre" id="pbarre" tabindex="-1"><button class="btn" id="pav" aria-label="Écran précédent" title="Écran précédent (←)">‹</button>
      <span class="pou"><b id="pno"></b> <span id="pti"></span></span>
      <button class="btn" id="pap" aria-label="Écran suivant" title="Écran suivant (→)">›</button>
      <span class="ptaille" id="pta" hidden><button class="btn clair" data-z="-1" aria-label="Texte plus petit" title="Texte plus petit">A−</button><button class="btn clair" data-z="1" aria-label="Texte plus grand" title="Texte plus grand">A+</button></span>
      <button class="btn clair" id="prg" title="Activité, niveaux, durée…" hidden>⚙ <span>Réglages</span></button>
      <button class="btn clair" id="pso" title="Sommaire (S)">☰ <span>Sommaire</span></button>
      <button class="btn clair" id="pfs" title="Plein écran (F)" aria-label="Plein écran">⛶</button>
      <button class="btn clair" id="pqu" title="Revenir au menu (Échap)">✕ <span>Menu</span></button></footer>
    <dialog id="somm" aria-labelledby="somt"><h2 id="somt">Sommaire</h2><ol class="somm">${liste.map((e, k) => `<li${e.i ? ` style="${teinte(ctx.appliDe(e.i.a))}"` : ''}><button type="button" data-k="${k}">${esc(nomDe(e))}</button></li>`).join('')}</ol><button class="btn clair" id="somf">Fermer</button></dialog>`;
  $('#toast').classList.remove('on');
  z.hidden = false; document.body.classList.add('en-projection');
  const scenes = $('#scenes', z), somm = $('#somm', z);

  // ───── Écrans
  const carte = (html) => `<div class="carte">${html}</div>`;
  function erreur(s, e, relancer) { s.innerHTML = carte(`<h2>Écran indisponible</h2><p>${RAISONS[e.message] ?? 'L’exercice n’a pas pu être ouvert.'}</p><button class="btn">Réessayer</button>`); $('button', s).onclick = relancer; }

  function cahier(s, e) {
    const evals = e.evals.map((x) => ({ no: x.n, texte: `${ctx.appliDe(x.a).nom} : ${ctx.chapitre(x)}` }));
    const dessine = () => { s.innerHTML = pageCahier(e.no === 1 ? dateFr() : '', evals, s.clientWidth / Math.max(1, s.clientHeight), esc).svg; };
    document.fonts.load("400 40px 'Playwrite FR Moderne'").then(dessine, dessine);
    return { ajuste: dessine };
  }

  /** Attend l'exercice ; si l'appli est verrouillée, demande son mot de passe ici. */
  function avecExercice(s, it, suite) {
    let vif = true;
    const go = async () => {
      const a = ctx.appliDe(it.a);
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
      const H = innerHeight, grand = Math.min(H * 0.068, innerWidth * 0.042), petit = Math.max(16, Math.min(H * 0.031, innerWidth * 0.024));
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
  function parAppli(s, it) {
    const a = ctx.appliDe(it.a); let c = null, vif = true;
    const place = () => { if (c) { const b = s.getBoundingClientRect(); cadrer(c.f, 'prof', b.width, b.height); } };
    const go = async () => {
      if (!estOuvert(it.a)) { s.innerHTML = carte(`<h2>🔒 ${esc(a.nom)}</h2><p>Cet écran vient de l’espace enseignant.</p>`); $('.carte', s).append(ctx.formulaire(a, () => vif && go())); return; }
      s.innerHTML = '<p class="charge">Ouverture de l’exercice…</p>';
      try {
        const x = await montrer(it.a, it.n, { onPlein: plein, onTouche: (t) => (t === 'quitter' ? quitter() : aller(i + (t === 'apres' ? 1 : -1))), onFini: () => vif && fini() });
        if (!vif) { ranger(x); return; }
        c = x; place(); c.f.classList.add('devant'); s.innerHTML = ''; c.f.focus();
      } catch (e) { if (vif) erreur(s, e, go); }
    };
    const fini = () => { ranger(c); c = null; s.innerHTML = carte(`<h2>Exercice terminé</h2><div class="actions"><button class="btn clair" data-f="re">↺ Revoir l’exercice</button>${i < liste.length - 1 ? '<button class="btn" data-f="su">Écran suivant ›</button>' : ''}</div>`); $('[data-f="re"]', s).onclick = go; const su = $('[data-f="su"]', s); if (su) su.onclick = () => aller(i + 1); $('#pbarre', z).focus({ preventScroll: true }); };
    go();
    return { ajuste: place, focus: () => c?.f.focus(), quitte() { vif = false; if (c) ranger(c); c = null; } };
  }

  // Modelage : l'exercice à gauche, un Seyès vierge à droite avec un stylo.
  function modelage(s, it, E) {
    let ex = null, st = null, pages = [];
    s.innerHTML = `<div class="mod" style="--g:${E.part}%"><section class="mex"><p class="charge">Ouverture…</p></section><div class="poignee" role="separator" tabindex="0" aria-label="Largeur de l’exercice" aria-orientation="vertical" aria-valuemin="25" aria-valuemax="70" aria-valuenow="${E.part}" title="Faire glisser pour partager l’écran"></div>
      <section class="mcah"><div class="stylo" role="toolbar" aria-label="Stylo">
        ${Object.entries(COULEURS).map(([n, c]) => `<button type="button" class="coul" data-c="${n}" style="--c:${c}" aria-label="Stylo ${n}" title="Stylo ${n}"></button>`).join('')}<span class="sep"></span>
        ${Object.entries(TRAITS).map(([n, w]) => `<button type="button" class="trait" data-w="${n}" aria-label="Trait ${n}" title="Trait ${n}"><i style="height:${3 + w * 6}px"></i></button>`).join('')}<span class="sep"></span>
        <button type="button" class="btn clair" data-o="gomme">Gomme</button><button type="button" class="btn clair" data-o="annuler">↶ Annuler</button><button type="button" class="btn clair" data-o="effacer">Tout effacer</button><span class="sep"></span>
        <button type="button" class="btn clair" data-o="moins" aria-label="Carreaux plus petits" title="Carreaux plus petits">▦−</button><button type="button" class="btn clair" data-o="plus" aria-label="Carreaux plus grands" title="Carreaux plus grands">▦+</button></div>
        <div class="feuillet"><div class="fond"></div><canvas aria-label="Zone d’écriture"></canvas></div></section></div>`;
    const mod = $('.mod', s), mex = $('.mex', s), fe = $('.feuillet', s);
    const etatOutils = () => {
      $$('.coul', s).forEach((b) => b.setAttribute('aria-pressed', String(!outil.gomme && b.dataset.c === outil.couleur)));
      $$('.trait', s).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === outil.trait)));
      $('[data-o="gomme"]', s).setAttribute('aria-pressed', String(outil.gomme)); $('[data-o="annuler"]', s).disabled = !E.encre.actes.length;
      $('[data-o="moins"]', s).disabled = E.rangs >= 18; $('[data-o="plus"]', s).disabled = E.rangs <= 6;
    };
    st = stylo($('canvas', s), E.encre, outil, etatOutils);
    const papier = () => { const w = fe.clientWidth, h = fe.clientHeight; if (!w || !h) return; const mm = h / (E.rangs * 8); $('.fond', s).innerHTML = svg(w / mm, h / mm, lignes(w / mm, h / mm), 'vierge'); st.taille(w, h, mm); };
    $$('.coul', s).forEach((b) => { b.onclick = () => { outil.couleur = b.dataset.c; outil.gomme = false; etatOutils(); }; });
    $$('.trait', s).forEach((b) => { b.onclick = () => { outil.trait = b.dataset.w; etatOutils(); }; });
    $$('[data-o]', s).forEach((b) => { b.onclick = () => { const o = b.dataset.o; if (o === 'gomme') outil.gomme = !outil.gomme; else if (o === 'annuler') st.annuler(); else if (o === 'effacer') st.effacer(); else { E.rangs += o === 'moins' ? 1 : -1; papier(); } etatOutils(); }; });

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
      const grand = Math.max(1, Math.min(innerHeight * 0.05, mex.clientWidth * 0.06) / base), lisible = Math.max(16, Math.min(innerHeight * 0.024, mex.clientWidth * 0.032)) / base;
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
      const n = nbQuestions(ex), H = mex.clientHeight - (parseFloat(getComputedStyle(mex).paddingTop) || 0) * 2, L = mex.clientWidth, haut = Math.min(innerHeight * 0.06, L * 0.07), lisible = Math.max(16, Math.min(innerHeight * 0.027, L * 0.036));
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
    po.onpointerdown = (e) => { po.setPointerCapture(e.pointerId); po.onpointermove = (m) => { const b = mod.getBoundingClientRect(); part(innerHeight > innerWidth ? (m.clientY - b.top) / b.height * 100 : (m.clientX - b.left) / b.width * 100); }; };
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
    const z = W < 700 ? 1 : Math.max(0.6, Math.min(3, Math.max(1, Math.min(W / LARGEUR[mode], H / 560)) * 1.12 ** reglage[mode]));
    f.style.cssText = `width:${W / z}px;height:${H / z}px;transform:scale(${z});transform-origin:0 0`;
  }
  function agrandie(s, mode) {
    const f = $('iframe', s); if (!f) return;
    cadrer(f, mode, s.clientWidth, s.clientHeight);
  }
  // Leçon et « En classe » : l'appli elle-même, ouverte sur la notion.
  function appli(s, it, mode) {
    const a = ctx.appliDe(it.a);
    if (!a.pont) { // appli sans « mode prof » : son écran de choix, la notion déjà cochée
      const f = Object.assign(document.createElement('iframe'), { title: nomDe({ type: mode, i: it }), allow: 'autoplay; screen-wake-lock; clipboard-write', src: `${a.url}#${mode}?n=${encodeURIComponent(it.c)}` });
      s.append(f); agrandie(s, mode); return { ajuste: () => agrandie(s, mode) };
    }
    s.innerHTML = '<p class="charge">Ouverture de l’appli…</p>';
    const fini = () => {
      if ($('.fini', s)) return;
      const d = document.createElement('div'); d.className = 'fini';
      d.innerHTML = `<span>Activité terminée.</span><button class="btn clair" data-f="re">↺ Recommencer</button>${i < liste.length - 1 ? '<button class="btn" data-f="su">Écran suivant ›</button>' : ''}`;
      s.append(d); $('[data-f="re"]', d).onclick = () => { c.fermer(); s.innerHTML = ''; vue = ecransVus[i] = appli(s, it, mode); }; const su = $('[data-f="su"]', d); if (su) su.onclick = () => aller(i + 1);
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
    fermeLoupe();
    if (i >= 0) { const s = $(`[data-s="${i}"]`, scenes); if (liste[i].type === 'apprendre') s.hidden = true; else { vue?.quitte?.(); s.remove(); delete ecransVus[i]; } }
    i = k; const e = liste[i]; ctx.onEcran?.(i);
    let s = $(`[data-s="${i}"]`, scenes);
    $('#pno', z).textContent = `${i + 1} / ${liste.length}`; $('#pti', z).textContent = nomDe(e);
    $('#pav', z).disabled = i === 0; $('#pap', z).disabled = i === liste.length - 1;
    $$('.somm button', z).forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    $('#pta', z).hidden = !(e.type in LARGEUR) || (e.type === 'prof' && !ctx.appliDe(e.i.a).projection);
    if (s) { s.hidden = false; vue = ecransVus[i]; vue.ajuste?.(); } else {
      s = document.createElement('div'); s.className = `scene s-${e.type}`; s.dataset.s = i; scenes.append(s);
      vue = ecransVus[i] = e.type === 'cahier' ? cahier(s, e) : e.type === 'modelage' ? modelage(s, e.i, etats[i]) : e.type === 'prof' ? prof(s, e.i, etats[i]) : appli(s, e.i, e.type);
    }
    $('#prg', z).hidden = !vue.regler;
    $('#pbarre', z).focus({ preventScroll: true });
  }

  // ───── Loupe : un document en grand
  let loupe = null;
  function agrandir(im) { if (!im) return; fermeLoupe(); loupe = document.createElement('button'); loupe.type = 'button'; loupe.className = 'loupe'; loupe.setAttribute('aria-label', 'Fermer le document agrandi'); loupe.append(Object.assign(new Image(), { src: im.src, alt: im.alt })); loupe.onclick = fermeLoupe; z.append(loupe); loupe.focus(); }
  function fermeLoupe() { loupe?.remove(); loupe = null; }
  const loupes = (r) => $$('.docs img', r).forEach((im) => { im.onclick = () => agrandir(im); });

  // ───── Commandes
  const plein = () => { if (document.fullscreenElement) { sortieVoulue = true; document.exitFullscreen(); } else document.documentElement.requestFullscreen?.().catch(() => {}); };
  const sommaire = () => { if (!somm.open) somm.showModal(); };
  somm.addEventListener('close', () => vue?.focus?.());
  function touche(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || somm.open) return;
    if (e.key === 'Escape') { if (loupe) fermeLoupe(); else if (!document.fullscreenElement) quitter(); return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (loupe) { if (k === 'z') fermeLoupe(); return; }
    if ((k === ' ' || k === 'Enter') && e.target.closest?.('button')) return;
    if (vue?.touche?.(k)) { e.preventDefault(); return; }
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); aller(i + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); aller(i - 1); }
    else if (k === 's') sommaire(); else if (k === 'f') plein();
  }
  // Échap en plein écran est pris par le navigateur : la sortie du plein écran ramène au menu (sauf bouton ⛶, loupe ou sommaire).
  function ecranChange() { if (document.fullscreenElement) return; if (sortieVoulue) sortieVoulue = false; else if (loupe) fermeLoupe(); else if (!somm.open) quitter(); }
  let t = 0; const taille = () => { clearTimeout(t); t = setTimeout(() => vue?.ajuste?.(), 80); };
  function quitter() {
    document.removeEventListener('keydown', touche); document.removeEventListener('fullscreenchange', ecranChange); window.removeEventListener('resize', taille);
    Object.values(ecransVus).forEach((v) => v.quitte?.());
    z.innerHTML = ''; z.hidden = true; document.body.classList.remove('en-projection');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    ctx.onFin?.();
  }
  $('#pav', z).onclick = () => aller(i - 1); $('#pap', z).onclick = () => aller(i + 1); $('#pso', z).onclick = sommaire; $('#prg', z).onclick = () => vue?.regler?.(); $('#pfs', z).onclick = plein; $('#pqu', z).onclick = quitter; $('#somf', z).onclick = () => somm.close();
  $$('[data-z]', z).forEach((b) => { b.onclick = () => { const m = liste[i].type; reglage[m] = Math.max(-6, Math.min(6, reglage[m] + Number(b.dataset.z))); vue?.ajuste?.(); }; });
  $$('.somm button', z).forEach((b) => { b.onclick = () => { somm.close(); aller(Number(b.dataset.k)); }; });
  document.addEventListener('keydown', touche); document.addEventListener('fullscreenchange', ecranChange); window.addEventListener('resize', taille);
  document.documentElement.requestFullscreen?.().catch(() => {});
  aller(depart);
}
