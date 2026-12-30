// Les missions (tâches complexes, en équipe) : leur carte dans le menu, et l'écran pour en choisir une. L'écran projeté, lui, est dessiné par le module Missions.
// Ne pas confondre : v est le niveau de classe (« CM2 »), n les niveaux de la mission (« Niveau 1 », « Niveau 2 », « Niveau 3 »).
import { appliDe, matieresDe, moduleDe, nomNiveau, teinte } from './catalogue.js';
import { cleAppli, niveauDe, baseDe } from './niveaux.js';
import { estOuvert, missionsDe } from './pont.js';
import { esc } from './valide.js';
import { suiteCours, auMenu } from './menu.js';
export const GENRES = ['guidé', 'avec contrainte', 'ouvert'];
const TYPES = { collecter: 'Collecter', rediger: 'Rédiger', corriger: 'Corriger', resoudre: 'Résoudre', inventer: 'Inventer', agir: 'Agir sur le réel', creer: 'Créer un document' };
const $$ = (s, r) => [...r.querySelectorAll(s)];
/** « Étude de la langue 04 », et le titre du chapitre si l'appli le donne. */
const court = (v, [a, c]) => `${appliDe(cleAppli(a, v)).nom} ${c}`;
const titreChapitre = (v, [a, c]) => appliDe(cleAppli(a, v)).chapitres?.find(([id]) => id === c)?.[1] ?? '';
const long = (v, x) => [court(v, x), titreChapitre(v, x)].filter(Boolean).join(' : ');
const logo = (v, x) => (x ? appliDe(cleAppli(x[0], v)).logo : 'assets/logo.png');
export const nbSeances = (m, n) => Math.max(...n.map((k) => m.niveaux[k - 1].seances));
export const missionDe = (i) => missionsDe(moduleDe(i.v)?.id).find((m) => m.id === i.i);
/** Ce que le menu affiche : le titre si le module est ouvert ; sinon le chapitre, car le titre est protégé. perdu : la mission n'existe plus. */
export function resumer(i) {
  const mod = moduleDe(i.v), m = missionDe(i), k = m ? m.chapitre : i.k, choix = m?.auChoix && i.c ? long(i.v, [m.auChoix, i.c]) : '';
  return { titre: m?.titre ?? (k ? `Mission · ${court(i.v, k)}` : 'Mission croisée'), detail: m ? (k ? long(i.v, k) : `Mission croisée${choix ? ` · ${choix}` : ''}`) : k ? titreChapitre(i.v, k) : 'Le titre apparaît une fois le site déverrouillé.', logo: logo(i.v, k ?? (m?.auChoix ? [m.auChoix] : null)),
    perdu: !!mod && estOuvert(mod.id) && !m, seule: !mod };
}
/** Pour la barre et le sommaire de la projection. */
export const nomMission = (i) => { const m = missionDe(i), k = m?.chapitre ?? i.k; return m?.titre ?? (k ? court(i.v, k) : 'mission croisée'); };
export const pastilles = (n) => n.map((k) => `<span class="nm n${k}">Niveau ${k}</span>`).join('');

/** « Missions en cours » : les dernières projetées sur cet ordinateur. L : la liste ; menus : { matin, aprem } ; aujourdhui : « 2026-12-29 » ; marque(i) : couleur du niveau de classe, à plusieurs niveaux. */
export function coursHtml(L, menus, aujourdhui, marque) {
  const joli = (d) => (d === aujourdhui ? 'aujourd’hui' : new Date(`${d}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
  return `<h2 id="h-cours">Mission${L.length > 1 ? 's' : ''} en cours</h2><ul>${L.map((x, k) => {
    const r = resumer(x), { seance, finie } = suiteCours(x, aujourdhui), c = marque(x), non = r.perdu || r.seule;
    const bouton = (d, mot, la) => (auMenu(menus[d], x, seance) ? `<button type="button" class="btn clair" disabled>✓ ${la}</button>` : `<button type="button" class="btn${finie ? ' clair' : ''}" data-re="${k}" data-d="${d}" aria-label="${esc(r.titre)} : séance ${seance}, ${mot}">${mot}</button>`);
    return `<li><img src="${esc(r.logo)}" alt=""><div class="quoi"><b>${c ? `<span class="niv" style="--n:${c}">${esc(x.g ? 'Toute la classe' : nomNiveau(x.v))}</span>` : ''}${esc(r.titre)}</b><small>${esc(r.detail)}</small><span class="mpast">${pastilles(x.n)}</span><small>Commencée ${joli(x.debut)}. Dernière fois : ${joli(x.vu)}, séance ${x.s} sur ${x.nb}.</small></div>
      <div class="mreprise">${r.perdu ? '<span class="perdu">Cette mission n’existe plus.</span>' : r.seule ? '<span class="perdu">Pas de missions en ligne pour ce niveau.</span>' : `<b>${finie ? 'Toutes les séances sont faites. Revoir la séance' : x.vu === aujourdhui ? 'Remettre en séance' : 'Reprendre en séance'} ${seance} :</b>${bouton('matin', 'ce matin', 'au menu du matin')}${bouton('aprem', 'cet après-midi', 'au menu de l’après-midi')}`}<button type="button" class="btn${finie || non ? '' : ' clair'}" data-te="${k}" aria-label="${esc(r.titre)} : ${non ? 'retirer' : 'terminée'}">${non ? 'Retirer' : 'Terminée'}</button></div></li>`;
  }).join('')}</ul><p class="note">Les dernières missions projetées depuis cet ordinateur. Cette liste est séparée de celle du module Missions : ce que vous notez dans l’une n’apparaît pas dans l’autre.</p>`;
}

/** L'écran de choix. ctx : { d (fenêtre), titre, jour, v (niveau de classe), i (mission à changer, ou null), derniers (niveaux de mission cochés la dernière fois), formulaire(appli, ok), valider(mission), mot (texte du bouton), parmi (mission pour toute la classe : les niveaux de classe où piocher) } */
export function choisirMission({ d, titre, jour, v, i: av, derniers, formulaire, valider, mot, parmi = null }) {
  let mod = moduleDe(v); const P = { id: av?.i ?? null, n: [...(av?.n ?? derniers)], s: av?.s ?? 1, c: av?.c ?? null, doc: av?.d ?? 0, appli: null };
  d.classList.remove('teinte'); d.classList.add('large');
  /** Les chapitres du jour, le matin d'abord, sans doublon. */
  const chapitresDuJour = () => [...new Map(Object.values(jour).flatMap((m) => ['e', 'm', 'l', 'x'].flatMap((s) => m[s])).filter((x) => niveauDe(x.a) === v).map((x) => [`${baseDe(x.a)} ${x.c}`, [baseDe(x.a), x.c]])).values()]; let duJour = chapitresDuJour();
  const deja = (id) => Object.values(jour).some((m) => (m.t ?? []).some((x) => x.i === id && x.v === v));
  const bouton = (m, sous, nu = false) => `<button type="button" class="mch" data-i="${esc(m.id)}" aria-pressed="${P.id === m.id}">${nu ? '' : `<img src="${esc(logo(v, m.chapitre ?? (m.auChoix ? [m.auChoix] : null)))}" alt="">`}<span><b>${esc(m.titre)}</b><small>${esc(sous)}</small></span>${deja(m.id) ? '<span class="mdeja">✓ au menu</span>' : ''}</button>`;
  function listes(L) {
    const J = duJour.flatMap((x) => L.filter((m) => m.chapitre?.[0] === x[0] && m.chapitre[1] === x[1])), X = L.filter((m) => !m.chapitre), M = matieresDe(v), connues = new Set(M.flatMap((m) => m.applis.map((a) => baseDe(a.id))));
    const de = (b) => L.filter((m) => m.chapitre?.[0] === b), autres = [...new Set(L.filter((m) => m.chapitre && !connues.has(m.chapitre[0])).map((m) => m.chapitre[0]))];
    const groupe = (nom, couleur, B) => (B.length ? `<h4 style="color:${couleur}">${esc(nom)}</h4><div class="mapplis">${B.map((b) => { const a = appliDe(cleAppli(b, v)); return `<button type="button" data-b="${esc(b)}" aria-expanded="${P.appli === b}"><img src="${esc(a.logo)}" alt=""><b>${esc(a.nom)}</b> ${de(b).length}</button>`; }).join('')}</div>${B.includes(P.appli) ? `<div class="mliste">${de(P.appli).map((m) => bouton(m, long(v, m.chapitre).replace(`${appliDe(cleAppli(P.appli, v)).nom} `, ''), true)).join('')}</div>` : ''}` : '');
    const besoin = (m) => { const N = [...new Map(m.niveaux.flatMap((n) => n.notions).map((x) => [x.join(' '), x])).values()]; return [...(m.auChoix ? [`Un chapitre au choix : ${appliDe(cleAppli(m.auChoix, v)).nom}`] : []), ...N.filter(([, c]) => c !== '*').map((x) => court(v, x))].join(' · '); };
    return `<section><h3>1. Les chapitres de votre journée</h3>${J.length ? J.map((m) => bouton(m, long(v, m.chapitre))).join('') : '<p class="note">Aucun pour l’instant : dès qu’un chapitre est au menu, sa mission arrive ici.</p>'}</section>
      <section><h3>2. Toutes les missions</h3>${M.map((m) => groupe(m.nom, m.couleur, m.applis.map((a) => baseDe(a.id)).filter((b) => de(b).length))).join('')}${groupe('Autres', 'var(--nuit)', autres)}</section>
      ${X.length ? `<section><h3>3. Les missions croisées</h3><p class="note">Elles mélangent plusieurs chapitres. Vérifiez qu’ils ont été vus : ce site ne sait pas où en est votre classe.</p>${X.map((m) => bouton(m, besoin(m), true)).join('')}</section>` : ''}`;
  }
  function fiche(m) {
    if (!m) return `<p class="mvide">${av && P.id ? 'Cette mission n’existe plus. Choisissez-en une autre dans la liste.' : 'Choisissez une mission dans la liste : ses trois phrases s’affichent ici.'}</p>`;
    const nb = P.n.length ? nbSeances(m, P.n) : 3, s = Math.min(P.s, nb), noms = (N) => N.filter(([, c]) => c !== '*').map((x) => `<span title="${esc(titreChapitre(v, x))}">${esc(court(v, x))}</span>`).join(' · '), manque = !P.n.length ? 'Cochez au moins un niveau' : m.auChoix && !P.c ? 'Choisissez le chapitre' : '';
    return `<p class="note">${esc(m.chapitre ? long(v, m.chapitre) : 'Mission croisée')} · ${esc(TYPES[m.type] ?? '')}</p><h3 id="mtitre">${esc(m.titre)}</h3>
      ${m.auChoix ? `<label class="chap">Chapitre de ${esc(appliDe(cleAppli(m.auChoix, v)).nom.toLowerCase())} <select class="champ" data-c><option value="">À choisir</option>${(appliDe(cleAppli(m.auChoix, v)).chapitres ?? []).map(([id, t]) => `<option value="${esc(id)}" ${id === P.c ? 'selected' : ''}>${esc(id)} ${esc(t)}</option>`).join('')}</select></label>` : ''}
      <p class="mlire">Lisez, puis cochez un, deux ou trois niveaux. Chaque équipe choisira le sien.</p>
      ${m.niveaux.map((n, k) => `<button type="button" class="mniv n${k + 1}" data-n="${k + 1}" aria-pressed="${P.n.includes(k + 1)}"><span class="mcase" aria-hidden="true">${P.n.includes(k + 1) ? '✓' : ''}</span><span><b>Niveau ${k + 1}</b> · ${GENRES[k]}, ${n.seances} séance${n.seances > 1 ? 's' : ''}<span class="mphrase">${esc(n.phrase)}</span>${!m.chapitre && noms(n.notions) ? `<small>Il faut avoir vu : ${noms(n.notions)}</small>` : ''}</span></button>`).join('')}
      ${m.avec.length ? `<p class="note">Mobilise aussi : ${m.avec.map((a) => esc(appliDe(cleAppli(a, v)).nom)).join(', ')}.</p>` : ''}
      ${m.docAuChoix ? `<div class="mrang" role="group" aria-label="Prix du document"><b>Prix</b>${['Entiers', 'À virgule'].map((t, k) => `<button type="button" class="btn clair" data-d="${k}" aria-pressed="${P.doc === k}">${t}</button>`).join('')}</div>` : ''}
      <div class="mrang" role="group" aria-label="Séance"><b>Séance</b>${Array.from({ length: nb }, (_, k) => `<button type="button" class="btn clair" data-s="${k + 1}" aria-pressed="${s === k + 1}">${k + 1}</button>`).join('')}<span class="note">sur ${nb}, de 30 à 40 minutes chacune</span></div>
      <div class="mok"><button type="button" class="btn grand" data-ok ${manque ? 'disabled' : ''}>${manque || esc(mot)}</button></div>`;
  }
  function paint(garde = '') {
    const y = d.querySelector('.mgauche')?.scrollTop ?? 0, tete = `<div class="dtete"><h2 id="choixt">${esc(titre)}</h2><button type="button" class="btn clair" data-f>Fermer</button></div>${parmi?.length > 1 ? `<div class="mrang mparmi" role="group" aria-label="Missions de quel niveau de classe ?"><b>Missions de</b>${parmi.map((w) => `<button type="button" class="btn clair" data-w="${w}" aria-pressed="${w === v}">${esc(nomNiveau(w))}</button>`).join('')}<span class="note">La même mission sera montrée à toute la classe.</span></div>` : ''}`;
    const brancher = () => $$('[data-w]', d).forEach((b) => { b.onclick = () => { if (b.dataset.w === v) return; v = b.dataset.w; mod = moduleDe(v); duJour = chapitresDuJour(); Object.assign(P, { id: null, s: 1, c: null, doc: 0, appli: null }); paint(`[data-w="${v}"]`); }; });
    if (!estOuvert(mod.id)) { d.innerHTML = `${tete}<p class="note">🔒 Les missions sont réservées à l’enseignant : le mot de passe du site les ouvre.</p><div class="mcle"></div>`; d.querySelector('.mcle').append(formulaire(mod, () => paint())); d.querySelector('[data-f]').onclick = () => d.close(); brancher(); return; }
    const L = missionsDe(mod.id), m = L.find((x) => x.id === P.id);
    d.innerHTML = `${tete}<div class="mdeux"><div class="mgauche">${listes(L)}</div><div class="mdetail" aria-live="polite">${fiche(m)}</div></div>`;
    d.querySelector('.mgauche').scrollTop = y; brancher(); if (garde) d.querySelector(garde)?.focus({ preventScroll: true });
    d.querySelector('[data-f]').onclick = () => d.close();
    $$('[data-b]', d).forEach((b) => { b.onclick = () => { P.appli = P.appli === b.dataset.b ? null : b.dataset.b; paint(`[data-b="${b.dataset.b}"]`); }; });
    $$('[data-i]', d).forEach((b) => { b.onclick = () => {
      const x = L.find((y2) => y2.id === b.dataset.i); if (P.id !== x.id) { P.s = 1; P.doc = 0; P.c = x.auChoix ? duJour.find(([a]) => a === x.auChoix)?.[1] ?? null : null; } P.id = x.id; paint(`[data-i="${x.id}"]`);
      const f = d.querySelector('.mdetail'); if (matchMedia('(max-width: 900px)').matches) f.scrollIntoView({ block: 'start' });
    }; });
    $$('[data-n]', d).forEach((b) => { b.onclick = () => { const k = Number(b.dataset.n); P.n = P.n.includes(k) ? P.n.filter((x) => x !== k) : [...P.n, k].sort(); paint(`[data-n="${k}"]`); }; });
    $$('[data-s]', d).forEach((b) => { b.onclick = () => { P.s = Number(b.dataset.s); paint(`[data-s="${P.s}"]`); }; });
    $$('[data-d]', d).forEach((b) => { b.onclick = () => { P.doc = Number(b.dataset.d); paint(`[data-d="${P.doc}"]`); }; });
    const c = d.querySelector('select[data-c]'); if (c) c.onchange = () => { P.c = c.value || null; paint('select[data-c]'); };
    const ok = d.querySelector('[data-ok]'); if (ok) ok.onclick = () => { d.close(); valider({ v, i: m.id, n: P.n, s: Math.min(P.s, nbSeances(m, P.n)), ...(parmi ? { g: 1 } : {}), ...(m.auChoix ? { c: P.c } : {}), ...(m.docAuChoix ? { d: P.doc } : av?.i === m.id && av.v === v && av.d !== undefined ? { d: av.d } : {}), ...(m.chapitre ? { k: m.chapitre } : {}) }); };
  }
  paint(); d.showModal(); if (estOuvert(mod.id) && P.id) d.querySelector(`.mgauche [data-i="${P.id}"]`)?.scrollIntoView({ block: 'center' });
  if (av && matchMedia('(max-width: 900px)').matches) d.querySelector('.mdetail')?.scrollIntoView({ block: 'start' });
  return () => d.open && !d.contains(document.activeElement?.closest?.('form')) && document.activeElement?.tagName !== 'SELECT' && paint();
}
/** La carte d'une mission, dans le menu. */
export function carteMission(i, k, { V, marque, classe }) {
  const r = resumer(i), dit = `${r.titre}, ${i.n.map((x) => `niveau ${x}`).join(', ')}`;
  return `<li style="${teinte({ couleur: '#03123a', pastel: '#eef0f6', encre: '#03123a', surcouleur: '#ffffff' })}"><img src="${esc(r.logo)}" alt=""><span class="quoi"><b>${marque ? `<span class="niv" style="--n:${marque}">${esc(i.g ? 'Toute la classe' : nomNiveau(i.v))}</span>` : ''}${esc(r.titre)}</b><small>${esc(r.detail)}</small>${i.g ? `<small>Mission de ${esc(nomNiveau(i.v))}, pour toute la classe.</small>` : ''}<span class="mpast">${pastilles(i.n)}<span>Séance ${i.s}</span></span>${r.perdu ? '<small class="perdu">Cette mission n’existe plus : à remplacer.</small>' : r.seule ? '<small class="perdu">Pas de missions en ligne pour ce niveau de classe.</small>' : ''}</span>
    <span class="ordre">${r.seule || !classe ? '' : `<button type="button" data-q="${k}" aria-label="Changer ${esc(dit)}" title="Changer la mission, les niveaux ou la séance">✎</button>`}${V.length > 1 ? `<button type="button" data-m="-1" data-k="${k}" ${V[0] !== k ? '' : 'disabled'} aria-label="Monter ${esc(dit)}">↑</button><button type="button" data-m="1" data-k="${k}" ${V.at(-1) !== k ? '' : 'disabled'} aria-label="Descendre ${esc(dit)}">↓</button>` : ''}<button type="button" data-x="${k}" aria-label="Retirer ${esc(dit)}">✕</button></span></li>`;
}
