// Combien de lignes de Seyès sous chaque exercice ? Une proposition, d'après la consigne et les questions ; l'enseignante l'ajuste.
/** Lettres qu'un élève écrit sur une ligne (21 carreaux de 8 mm), selon son niveau : plus il est jeune, plus il écrit gros. Repères à ajuster. */
export const LETTRES = { cp: 18, ce1: 24, ce2: 30, cm1: 36, cm2: 42 };
export const MAXI = 28; // lignes au plus (une page)
const borne = (n) => Math.max(2, Math.min(MAXI, n));

/** appli : identifiant, sans le niveau ; niveau ; consigne : texte ; questions : [{ t: texte, fraction: oui/non }]. */
export function proposer({ appli, niveau = 'cm2', consigne = '', questions = [] }) {
  const longueur = (t) => Math.max(1, Math.ceil(t.length / LETTRES[niveau]));
  const C = consigne.toLowerCase(), Q = questions.map((q) => ({ ...q, t: q.t.replace(/\s+/g, ' ').trim().replace(/^[a-z0-9]{1,2}[).]\s*/i, '') }));
  const n = Math.max(1, Q.length), somme = (f) => (Q.length ? Q.reduce((t, q) => t + f(q), 0) : f({ t: '' }));
  if (appli === 'problemes') return borne(10 * n); // schéma, calcul, phrase
  if (appli === 'calcul-pose' || /\bpose\b.*\b(effectue|calcule)/.test(C)) { // trois opérations côte à côte
    const haut = (q) => { const m = q.t.match(/([\d\s,]+)\s*([+−×x÷:-])\s*([\d\s,]+)/); if (!m) return 6; const c = m[3].replace(/\D/g, '').length; return /[×x]/.test(m[2]) ? (c > 1 ? c + 4 : 4) : /[÷:]/.test(m[2]) ? 2 * m[1].replace(/\D/g, '').length + 1 : 5; };
    let t = 0; for (let k = 0; k < Q.length; k += 3) t += Math.max(...Q.slice(k, k + 3).map(haut)) + 1; return borne(t || 6);
  }
  if (/\b(trace|construis|reproduis|complète la figure)\b/.test(C)) return borne(12);
  if (/\b(rédige|raconte|imagine|décris|invente)\b|écris (un|une|ton|la suite) (court )?(texte|paragraphe|histoire|récit)/.test(C)) return borne(10 + 2 * (n - 1));
  if (/en (toutes )?lettres/.test(C)) return borne(n * (2 + (/encadre|décompose|arrondis/.test(C) ? 1 : 0)));
  // Calculs et nombres : presque pas de mots dans les questions
  const calcul = Q.length > 0 && Q.every((q) => q.fraction || (/\d/.test(q.t) && !/\p{L}{4,}/u.test(q.t)));
  if (calcul) { const h = Q.some((q) => q.fraction) ? 2 : 1; return borne((n >= 6 ? Math.ceil(n / 2) : n) * h); }
  const recopie = /recopie/.test(C), change = /réécris|récris|transforme|conjugue|mets |remplace/.test(C);
  return borne(somme(({ t }) => {
    const q = t.toLowerCase();
    if (/\b(rédige|raconte|imagine|invente)\b|écris (un|une) (court )?(texte|paragraphe)/.test(q)) return 8;
    if (/\b(explique|justifie|pourquoi|comment|prouve|décris)\b/.test(q)) return 3;
    if (recopie || change) return (recopie && change ? 2 : 1) * longueur(t);
    if (/\?\s*$/.test(t)) return 2;
    return 1;
  }) + 1);
}
/** Le même calcul à partir d'un exercice reçu d'une appli. */
export function pourExercice(appli, ex, niveau) {
  if (!ex.fiche) return proposer({ appli, niveau, consigne: ex.consigne, questions: ex.blocs.filter((b) => !b.mental).flatMap((b) => b.items).map((i) => ({ t: texte(i.q), fraction: false })) });
  const d = new DOMParser().parseFromString(ex.fiche.html, 'text/html'), dans = '.xql > li, .xqs > li, .xqs > .xq, .xit';
  let l = [...d.querySelectorAll(dans)]; l = l.filter((e) => !l.some((x) => x !== e && e.contains(x))); // le plus petit morceau
  const fraction = (e) => !!e.querySelector('[class*="frac"], .fr, .fra, math mfrac') || /^\D{0,4}\d+\s*\n\s*\d+\s*$/.test(e.textContent);
  return proposer({ appli, niveau, consigne: d.querySelector('.xcons')?.textContent ?? '', questions: l.map((e) => ({ t: e.textContent, fraction: fraction(e) })) });
}
const texte = (html) => new DOMParser().parseFromString(String(html), 'text/html').body.textContent;
