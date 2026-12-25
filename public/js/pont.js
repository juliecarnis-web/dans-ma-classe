// Dialogue avec les applis en ligne (js/pont-prof.js dans chaque appli), par messages entre cadres.
//  - chaque message part à l'origine EXACTE de l'appli, jamais « * » ;
//  - une réponse n'est lue que si elle vient du cadre attendu, de l'origine attendue, avec la forme attendue ;
//  - le mot de passe est transmis puis oublié ; l'appli déverrouillée reste ouverte dans un cadre invisible jusqu'à la fermeture de l'onglet.
import { chapitresOk, listeOk, exerciceOk, ficheOk, propreFiche } from './valide.js';

const origine = (a) => new URL(a.url, location.href).origin;
const adresse = (a, q) => { const u = new URL(a.url, location.href); u.search = q; return u.href; };
const ZONE = () => document.getElementById('cadres');

/** Un cadre qui sait parler à son appli. onFini : l'appli a terminé son activité. */
export class Cadre {
  constructor(a, { zone = ZONE(), titre = a.nom, onFini = null, onPlein = null, onTouche = null } = {}) {
    Object.assign(this, { onFini, onPlein, onTouche });
    this.a = a; this.origine = origine(a); this.attente = new Map(); this.suite = 1;
    const f = this.f = document.createElement('iframe');
    f.title = titre;
    f.allow = 'autoplay; screen-wake-lock; clipboard-write';
    this.ecoute = (e) => {
      if (e.source !== f.contentWindow || e.origin !== this.origine) return;
      const d = e.data;
      if (!d || typeof d !== 'object' || d.source !== 'pont-prof') return;
      if (d.type === 'fini') { this.onFini?.(); return; }
      if (d.type === 'plein') { this.onPlein?.(); return; }
      if (d.type === 'touche') { if (['avant', 'apres', 'quitter'].includes(d.touche)) this.onTouche?.(d.touche); return; }
      const p = this.attente.get(d.id);
      if (p && p.type === d.type) { this.attente.delete(d.id); clearTimeout(p.t); p.ok(d); }
    };
    window.addEventListener('message', this.ecoute);
    this.charge = new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('muet')), 20000); f.addEventListener('load', () => { clearTimeout(t); ok(); }, { once: true }); });
    this.charge.catch(() => {});
    f.src = adresse(a, 'pont=1');
    if (zone === ZONE()) this.cacher(true);
    zone.append(f);
  }
  cacher(oui) { if (oui) { this.f.tabIndex = -1; this.f.setAttribute('aria-hidden', 'true'); } else { this.f.removeAttribute('tabindex'); this.f.removeAttribute('aria-hidden'); } }
  async demander(type, data = {}, delai = 15000) {
    await this.charge;
    const id = this.suite++;
    return new Promise((ok, ko) => {
      const t = setTimeout(() => { this.attente.delete(id); ko(new Error('muet')); }, delai);
      this.attente.set(id, { type, ok, t });
      this.f.contentWindow.postMessage({ source: 'dans-ma-classe', v: 1, id, type, ...data }, this.origine);
    });
  }
  fermer() { window.removeEventListener('message', this.ecoute); for (const p of this.attente.values()) clearTimeout(p.t); this.attente.clear(); this.f.remove(); }
}

/** Ancienne façon (hub.js) : la liste des chapitres d'une appli qui n'a pas encore son « mode prof ». */
function parAccueil(a) {
  return new Promise((ok, ko) => {
    const f = document.createElement('iframe');
    f.title = `Chapitres de ${a.nom}`; f.hidden = true;
    let t = 0;
    const fin = () => { clearTimeout(t); window.removeEventListener('message', ecoute); f.remove(); };
    const ecoute = (e) => {
      if (e.source !== f.contentWindow || e.origin !== origine(a) || e.data?.source !== 'jrjm' || e.data.type !== 'catalogue') return;
      fin(); if (chapitresOk(e.data.chapitres)) ok(e.data.chapitres); else ko(new Error('forme'));
    };
    window.addEventListener('message', ecoute);
    const echec = () => { fin(); ko(new Error('muet')); };
    t = setTimeout(echec, 20000);
    f.addEventListener('load', () => { clearTimeout(t); t = setTimeout(echec, 4000); });
    f.src = `${adresse(a, 'hub=1')}#catalogue`;
    ZONE().append(f);
  });
}

const copie = (c) => c.map(([id, titre]) => [id, titre]);
/** Chapitres à jour de l'appli. Remplit a.chapitres, a.pont (a son mode prof), a.protege (a un espace enseignant), a.etat. */
/** Interroge toutes les applis, quatre à la fois (un ordinateur de classe est vite saturé). fait(appli) après chacune. */
export function actualiser(applis, fait) {
  const file = [...applis]; const suivante = () => { const a = file.shift(); if (a) catalogue(a).then(() => fait(a)).finally(suivante); };
  for (let k = 0; k < 4; k++) suivante();
}
async function catalogue(a) {
  if (!a.url) { a.etat = 'muet'; return; }
  const c = new Cadre(a); c.f.hidden = true;
  try {
    const r = await c.demander('bonjour', {}, a.pont ? 20000 : 9000);
    if (!r.ok || !chapitresOk(r.chapitres)) throw new Error('forme');
    a.chapitres = copie(r.chapitres); a.pont = true; a.protege = r.protege === true; a.projection = r.projection === true; a.reelle = r.reelle === true; a.reglable = r.reglable === true; a.etat = 'pret';
  } catch {
    if (a.pont && a.chapitres) { a.etat = 'pret'; return; } // déjà connue : elle est seulement lente ou hors ligne aujourd'hui
    try { a.chapitres = copie(await parAccueil(a)); a.pont = false; a.protege = false; a.reglable = false; a.etat = 'pret'; } catch { a.etat = a.chapitres ? 'pret' : 'muet'; }
  } finally { c.fermer(); }
}

// ───── Espaces enseignants ouverts (en mémoire)
const ouverts = new Map(); // appli → { cadre, exercices, cache }
export const estOuvert = (id) => ouverts.has(id);
export const exercicesDe = (id, chapitre) => (ouverts.get(id)?.exercices ?? []).filter((e) => chapitre === undefined || e.chapitre === chapitre);

/** Essaie le mot de passe. Renvoie '' si c'est ouvert, sinon la raison : mdp, absent, reseau, muet. */
const enCours = new Map();
export function deverrouiller(a, mdp) {
  if (enCours.has(a.id)) return enCours.get(a.id);
  const p = essayer(a, mdp).finally(() => enCours.delete(a.id)); enCours.set(a.id, p); return p;
}
async function essayer(a, mdp) {
  if (ouverts.has(a.id)) return '';
  const cadre = new Cadre(a, { titre: `Espace enseignant de ${a.nom}` });
  try {
    const b = await cadre.demander('bonjour', {}, 6000);
    if (!b.ok) throw new Error('muet');
    a.projection = b.projection === true; a.reelle = b.reelle === true;
    const r = await cadre.demander('deverrouiller', { mdp }, 60000);
    if (r.ok && listeOk(r.exercices)) { ouverts.set(a.id, { cadre, exercices: r.exercices.map(({ n, chapitre, titre }) => ({ n, chapitre, titre })), cache: new Map() }); return ''; }
    cadre.fermer();
    return ['mdp', 'absent'].includes(r.raison) ? r.raison : 'reseau';
  } catch { cadre.fermer(); return 'muet'; }
}
/** Referme une seule appli. */
export function refermer(id) { const o = ouverts.get(id); if (!o) return; ouverts.delete(id); o.cadre.fermer(); }
/** Un exercice complet, images comprises (gardé en mémoire). */
export function exercice(id, n) {
  const o = ouverts.get(id);
  if (!o) return Promise.reject(new Error('verrou'));
  if (!o.cache.has(n)) {
    const p = o.cadre.demander('exercice', { n }, 30000).then((r) => {
      if (!r.ok) throw new Error(['introuvable', 'image'].includes(r.raison) ? r.raison : 'erreur');
      if (r.fiche) {
        if (!ficheOk(r.fiche)) throw new Error('forme');
        const { css, police, taille, interligne, parents } = r.fiche;
        return { n, fiche: { html: propreFiche(r.fiche.html, o.cadre.origine), css, police, taille, interligne, parents }, docs: [] };
      }
      if (!exerciceOk(r.exercice)) throw new Error('forme');
      return { ...r.exercice, docs: r.exercice.docs.map((d) => ({ ...d, url: URL.createObjectURL(d.image) })) };
    });
    p.catch(() => o.cache.delete(n));
    o.cache.set(n, p);
  }
  return o.cache.get(n);
}
/** La projection de l'exercice par l'appli elle-même : son cadre invisible passe devant. Renvoie de quoi le ranger. */
export async function montrer(id, n, crochets) {
  const o = ouverts.get(id);
  if (!o) throw new Error('verrou');
  const c = o.cadre; Object.assign(c, crochets);
  const r = await c.demander('projeter', { n }, 30000);
  if (!r.ok) throw new Error(r.raison === 'introuvable' ? 'introuvable' : 'erreur');
  c.cacher(false);
  return c;
}
export function ranger(c) { c.cacher(true); Object.assign(c, { onFini: null, onPlein: null, onTouche: null }); c.f.classList.remove('devant'); c.f.style.cssText = ''; c.demander('ranger').catch(() => {}); }
export function verrouillerTout() {
  for (const o of ouverts.values()) { for (const p of o.cache.values()) p.then((e) => e.docs.forEach((d) => URL.revokeObjectURL(d.url)), () => {}); o.cadre.fermer(); }
  ouverts.clear();
}
