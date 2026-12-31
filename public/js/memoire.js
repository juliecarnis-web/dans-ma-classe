// « Rester déverrouillé sur cet ordinateur » : facultatif, seulement si l'enseignante coche la case.
//  - Les mots de passe sont chiffrés (AES-GCM) avec une clé tirée au hasard, propre à ce navigateur.
//  - La clé est dans IndexedDB, NON EXTRACTIBLE : le navigateur s'en sert, mais aucun script ne peut la lire ni la copier ailleurs.
//  - Ce n'est pas un coffre-fort : toute personne qui utilise cette session de l'ordinateur ouvre l'espace enseignant.
//  - « Tout verrouiller » efface la clé et le bloc.
const BASE = 'dans-ma-classe', LIEU = 'cles';
const b64 = (u8) => { let s = ''; for (const x of u8) s += String.fromCharCode(x); return btoa(s); };
const deb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const base = () => new Promise((ok, ko) => { const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => r.result.createObjectStore(LIEU); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ko(new Error('base')); });
async function faire(mode, f) {
  const d = await base();
  try { return await new Promise((ok, ko) => { const t = d.transaction(LIEU, mode), r = f(t.objectStore(LIEU)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(new Error('base')); }); } finally { d.close(); }
}
/** Forme du bloc enregistré. */
export const forme = (m) => !!m && typeof m === 'object' && m.v === 1 && [m.iv, m.bloc].every((x) => typeof x === 'string' && x.length > 10 && x.length < 40000 && /^[A-Za-z0-9+/]+=*$/.test(x));
const contenu = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length <= 60 && Object.entries(o).every(([k, v]) => /^[a-z][a-z0-9-]{0,39}$/.test(k) && typeof v === 'string' && v.length > 0 && v.length <= 200);
/** Chiffre les mots de passe { serrure: mot }. Renvoie le bloc à enregistrer, ou null si ce navigateur ne sait pas garder la clé. */
export async function sceller(mots) {
  try {
    let cle = await faire('readonly', (l) => l.get('cle'));
    if (!cle) { cle = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await faire('readwrite', (l) => l.put(cle, 'cle')); }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { v: 1, iv: b64(iv), bloc: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(JSON.stringify(mots))))) };
  } catch { return null; }
}
/** Les mots de passe retenus, ou null. */
export async function relire(m) {
  if (!forme(m)) return null;
  try {
    const cle = await faire('readonly', (l) => l.get('cle')); if (!cle) return null;
    const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(m.iv) }, cle, deb64(m.bloc))));
    return contenu(o) ? o : null;
  } catch { return null; }
}
export const oublier = () => faire('readwrite', (l) => l.delete('cle')).catch(() => {});
