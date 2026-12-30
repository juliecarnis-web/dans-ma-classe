// Contrôle de forme de tout ce qui arrive des applis, et nettoyage du HTML (gras, exposants, listes, tableaux… seulement).
const txt = (v, max) => typeof v === 'string' && v.length <= max;
const COULEUR = /^#[0-9a-f]{6}$/i, CHEMIN = /^[a-z0-9_-]+(\/[a-z0-9_-]+)*\.(png|svg|webp|jpg)$/i, liste = (l, max, f) => Array.isArray(l) && l.length <= max && l.every((x) => !!x && typeof x === 'object' && f(x));
/** catalogue.json d'un site (version 1). Les adresses sont relatives et simples : elles ne peuvent pas mener vers un autre site. */
export const catalogueOk = (c) => !!c && typeof c === 'object' && c.v === 1 && /^[a-z0-9-]{1,30}$/.test(c.site) && txt(c.nom, 80) && typeof c.coffreCommun === 'boolean'
  && liste(c.niveaux, 5, (n) => ['cp', 'ce1', 'ce2', 'cm1', 'cm2'].includes(n.id) && txt(n.nom, 20) && COULEUR.test(n.couleur)
    && liste(n.matieres, 20, (m) => txt(m.nom, 80) && COULEUR.test(m.couleur)
      && liste(m.applis, 40, (a) => txt(a.id, 40) && /^[a-z][a-z0-9-]*$/.test(a.id) && txt(a.nom, 80) && (a.logo === null || (txt(a.logo, 200) && CHEMIN.test(a.logo))) && (a.url === null || (txt(a.url, 200) && /^[a-z0-9-]+\/[a-z0-9-]+\/$/.test(a.url))))));
export const chapitresOk = (c) => Array.isArray(c) && c.length > 0 && c.length <= 200
  && c.every((x) => Array.isArray(x) && x.length === 2 && txt(x[0], 12) && x[0].length > 0 && txt(x[1], 300));
export const listeOk = (l) => Array.isArray(l) && l.length <= 2000 && l.every((x) => x && txt(x.n, 12) && x.n.length > 0 && txt(x.chapitre, 12) && txt(x.titre, 300));
/** Adresse du module Missions d'un niveau, dans le catalogue : même règle que pour une appli. Douteuse ou absente : pas de missions, le reste du catalogue marche. */
export const adresseMissions = (n) => (txt(n.missions, 200) && /^[a-z0-9-]+\/[a-z0-9-]+\/$/.test(n.missions) ? n.missions : '');
const APPLI = /^[a-z][a-z0-9-]{0,39}$/, CODE = /^[A-Za-z0-9_-]{1,12}$/, couple = (x, etoile = false) => Array.isArray(x) && x.length === 2 && txt(x[0], 40) && APPLI.test(x[0]) && txt(x[1], 12) && (CODE.test(x[1]) || (etoile && x[1] === '*'));
/** La liste des missions : identifiants, titres et phrases en texte simple (affichés comme du texte, jamais comme du HTML). */
export const missionsOk = (l) => Array.isArray(l) && l.length <= 1000 && l.every((m) => m && txt(m.id, 40) && APPLI.test(m.id) && txt(m.titre, 200) && txt(m.type, 20) && /^[a-z]+$/.test(m.type)
  && (m.chapitre === null || couple(m.chapitre)) && Array.isArray(m.avec) && m.avec.length <= 40 && m.avec.every((a) => txt(a, 40) && APPLI.test(a)) && (m.auChoix === null || (txt(m.auChoix, 40) && APPLI.test(m.auChoix)))
  && Array.isArray(m.niveaux) && m.niveaux.length === 3 && m.niveaux.every((n) => n && txt(n.phrase, 1000) && [1, 2, 3].includes(n.seances) && Array.isArray(n.notions) && n.notions.length <= 60 && n.notions.every((x) => couple(x, true)))) && new Set(l.map((m) => m.id)).size === l.length;
/** Changement fait au tableau dans une mission : { seance, niveaux }, ou null. */
export const seanceOk = (d) => { const niveaux = [1, 2, 3].filter((k) => Array.isArray(d.niveaux) && d.niveaux.includes(k)); return [1, 2, 3].includes(d.seance) && niveaux.length ? { seance: d.seance, niveaux } : null; };
export const exerciceOk = (e) => !!e && txt(e.n, 12) && txt(e.titre, 300) && txt(e.consigne, 5000)
  && Array.isArray(e.docs) && e.docs.length <= 12 && e.docs.every((d) => d && d.image instanceof Blob && /^image\/(jpeg|png|webp|gif)$/.test(d.image.type) && txt(d.legende, 5000) && txt(d.alt, 5000))
  && Array.isArray(e.blocs) && e.blocs.length <= 40 && e.blocs.every((b) => b && txt(b.titre, 2000) && Array.isArray(b.items) && b.items.length <= 100 && b.items.every((i) => i && txt(i.q, 20000) && txt(i.c, 20000)))
  && (e.aide === null || (e.aide && txt(e.aide.titre, 2000) && txt(e.aide.texte, 20000)));

export const ficheOk = (f) => !!f && txt(f.html, 3e7) && txt(f.css, 5e6) && txt(f.police, 500) && txt(f.interligne, 40) && typeof f.taille === 'number' && f.taille > 5 && f.taille < 60
  && Array.isArray(f.parents) && f.parents.length <= 12 && f.parents.every((c) => txt(c, 200));

/** Réglages de « En classe » : nombres, oui/non et mots simples seulement (mêmes règles que dans pont-prof.js). */
export function simple(v, prof = 0) {
  if (v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) return true;
  if (typeof v === 'string') return /^[\p{L}\p{N}\s,.;:+×÷%’()_-]{0,400}$/u.test(v);
  if (prof >= 6 || !v || typeof v !== 'object') return false;
  if (Array.isArray(v)) return v.length <= 60 && v.every((x) => simple(x, prof + 1));
  return Object.keys(v).length <= 60 && Object.entries(v).every(([k, x]) => /^[a-zA-Z]\w{0,30}$/.test(k) && simple(x, prof + 1));
}
export const reglagesOk = (r) => !!r && typeof r === 'object' && typeof r.prefs === 'object' && !Array.isArray(r.prefs) && simple(r.prefs) && /^(#classe[a-z-]{0,20}(\?[\w=&,.-]{0,200})?)?$/.test(r.adresse);

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BALISES = new Set('B STRONG I EM U S SUP SUB BR SPAN SMALL MARK P UL OL LI TABLE THEAD TBODY TR TH TD'.split(' '));
const JETER = new Set('SCRIPT STYLE IFRAME OBJECT EMBED TEMPLATE NOSCRIPT SVG MATH'.split(' '));
/** HTML d'une appli → HTML sûr : balises de texte seulement, sans aucun attribut (sauf colspan et rowspan). */
export function propre(html) {
  const src = new DOMParser().parseFromString(String(html), 'text/html').body;
  const copie = (n) => {
    if (n.nodeType === 3) return esc(n.data);
    if (n.nodeType !== 1 || JETER.has(n.nodeName.toUpperCase())) return '';
    const dedans = [...n.childNodes].map(copie).join('');
    if (!BALISES.has(n.nodeName)) return dedans;
    const t = n.nodeName.toLowerCase();
    if (t === 'br') return '<br>';
    const att = ['colspan', 'rowspan'].filter((a) => /^\d{1,2}$/.test(n.getAttribute(a) ?? '')).map((a) => ` ${a}="${n.getAttribute(a)}"`).join('');
    return `<${t}${att}>${dedans}</${t}>`;
  };
  return [...src.childNodes].map(copie).join('');
}

const INTERDITS = 'script, style, iframe, object, embed, link, meta, base, form, template, foreignObject, animate, set, audio, video';
/** Fiche dessinée par une appli (figures, opérations posées, bouliers…) → HTML sans rien d'actif : ni script, ni lien, ni adresse étrangère. */
export function propreFiche(html, origine) {
  const d = new DOMParser().parseFromString(String(html), 'text/html').body;
  d.querySelectorAll(INTERDITS).forEach((e) => e.remove());
  const image = (u) => { if (/^data:image\/(png|jpeg|gif|webp|svg\+xml)[;,]/.test(u)) return true; try { return new URL(u).origin === origine; } catch { return false; } };
  for (const e of d.querySelectorAll('*')) for (const { name, value } of [...e.attributes]) {
    const n = name.toLowerCase();
    const bon = n === 'src' ? e.nodeName === 'IMG' && image(value)
      : n === 'href' || n === 'xlink:href' ? value.startsWith('#') || (e.nodeName.toLowerCase() === 'image' && image(value))
        : n === 'style' ? !/url\(|expression|@import/i.test(value) : !/^on|^srcset$|^srcdoc$|^formaction$|^action$|^autofocus$/.test(n);
    if (!bon) e.removeAttribute(name);
  }
  return d.innerHTML;
}
