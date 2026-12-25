// Le trousseau : les mots de passe des applis, chiffrés avec UN mot de passe que l'enseignante seule connaît.
//  - Sur le disque (localStorage) : seulement un bloc AES-GCM illisible ; clé tirée du mot de passe par PBKDF2-SHA256.
//  - Ouvert : les mots de passe et la clé sont en mémoire, jusqu'à la fermeture ou l'actualisation de la page.
//  - Le mot de passe du trousseau n'est écrit nulle part : oublié, il ne se retrouve pas.
export const TOURS = 600000, MINI = 12;
const b64 = (u8) => { let s = ''; for (const x of u8) s += String.fromCharCode(x); return btoa(s); };
const deb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const net = (mdp) => mdp.normalize('NFC').trim();
let cle = null, sel = '', mots = null;

/** Forme d'un trousseau enregistré (ou repris d'un fichier). */
export const forme = (t) => !!t && typeof t === 'object' && t.trousseau === 'dans-ma-classe' && t.v === 1 && Number.isInteger(t.tours) && t.tours >= 100000 && t.tours <= 5000000
  && [t.sel, t.iv, t.bloc].every((x) => typeof x === 'string' && x.length > 10 && x.length < 40000 && /^[A-Za-z0-9+/]+=*$/.test(x));
const contenu = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length <= 60 && Object.entries(o).every(([k, v]) => /^[a-z][a-z0-9-]{0,39}$/.test(k) && typeof v === 'string' && v.length > 0 && v.length <= 200);
async function deriver(mdp, s, tours) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(net(mdp)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: s, iterations: tours }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sceller() {
  const iv = crypto.getRandomValues(new Uint8Array(12)); // neuf à chaque enregistrement
  const bloc = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(JSON.stringify(mots))));
  return { trousseau: 'dans-ma-classe', v: 1, tours: TOURS, sel, iv: b64(iv), bloc: b64(bloc) };
}
export const ouvert = () => mots !== null;
export const connait = (id) => mots !== null && Object.hasOwn(mots, id);
export const motDe = (id) => (connait(id) ? mots[id] : '');
export const nombre = () => (mots ? Object.keys(mots).length : 0);
export const assezLong = (mdp) => net(mdp).length >= MINI;
/** Nouveau trousseau. Renvoie le bloc à enregistrer. */
export async function creer(mdp, premiers = {}) {
  const s = crypto.getRandomValues(new Uint8Array(16)), c = await deriver(mdp, s, TOURS);
  cle = c; sel = b64(s); mots = { ...premiers }; return sceller();
}
/** Vrai si c'est le bon mot de passe. */
export async function ouvrir(mdp, t) {
  if (!forme(t)) return false;
  try {
    const c = await deriver(mdp, deb64(t.sel), t.tours);
    const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(t.iv) }, c, deb64(t.bloc))));
    if (!contenu(o)) return false;
    if (t.tours !== TOURS) { await creer(mdp, o); return true; }
    cle = c; sel = t.sel; mots = { ...o }; return true;
  } catch { return false; }
}
/** Ajoute, remplace ou retire (mdp vide) un mot de passe. Renvoie le bloc à enregistrer. */
export async function retenir(id, mdp) { if (!mots) return null; if (mdp) mots[id] = mdp; else delete mots[id]; return sceller(); }
export function fermer() { cle = null; sel = ''; mots = null; }
