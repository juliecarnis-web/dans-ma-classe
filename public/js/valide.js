// Contrôle de forme de tout ce qui arrive des applis, et nettoyage du HTML (gras, exposants, listes, tableaux… seulement).
const txt = (v, max) => typeof v === 'string' && v.length <= max;
export const chapitresOk = (c) => Array.isArray(c) && c.length > 0 && c.length <= 200
  && c.every((x) => Array.isArray(x) && x.length === 2 && txt(x[0], 12) && x[0].length > 0 && txt(x[1], 300));
export const listeOk = (l) => Array.isArray(l) && l.length <= 2000 && l.every((x) => x && txt(x.n, 12) && x.n.length > 0 && txt(x.chapitre, 12) && txt(x.titre, 300));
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
