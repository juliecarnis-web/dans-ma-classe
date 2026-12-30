// Les niveaux de classe. Une appli du menu s'écrit « numeration@cm1 ». Sans niveau, c'est le CM2 : les menus et les liens d'avant le restent.
export const NIVEAUX = ['cp', 'ce1', 'ce2', 'cm1', 'cm2'];
const REF = 'cm2', CYCLES = { cp: 2, ce1: 2, ce2: 2, cm1: 3, cm2: 3 };
/** « numeration@cm1 » → « cm1 » ; « numeration » → « cm2 ». */
export const niveauDe = (a) => a.split('@')[1] ?? REF;
export const baseDe = (a) => a.split('@')[0];
export const cleAppli = (id, niveau) => (niveau === REF ? id : `${id}@${niveau}`);
/** Le module Missions d'un niveau, parmi les applis à ouvrir : « *cm2 » (aucune appli ne peut porter ce nom). */
export const cleMissions = (niveau) => `*${niveau}`;
/** Une seule écriture par appli : « numeration@cm2 » devient « numeration ». Autre chose qu'un texte : ''. */
export const normale = (a) => (typeof a === 'string' ? a.replace(`@${REF}`, '') : '');
/** Forme d'une appli du menu : le menu garde même celles que le catalogue ne connaît pas (encore). */
export const idAppli = (a) => typeof a === 'string' && /^[a-z][a-z0-9-]{0,39}(@(cp|ce1|ce2|cm1))?$/.test(a);
/** « Ma classe » : un ou plusieurs niveaux, du plus petit au plus grand, sans doublon. */
export const classeOk = (l) => { const c = NIVEAUX.filter((n) => Array.isArray(l) && l.includes(n)); return c.length ? c : [REF]; };
export const memeCycle = (classe) => new Set(classe.map((n) => CYCLES[n])).size < 2;
