#!/usr/bin/env python3
"""Un faux site du cycle 3 (13 applis CM2, 4 en CM1) qui répond au portail comme les vraies applis : pour essayer le portail sans l'atelier.
   python3 tests/faux-site.py <dossier>, puis ESSAI=<dossier> python3 tests/projection.py (ou composition, niveaux, ecriture, trousseau, catalogue).
Il ne remplace pas les vraies applis : e2e.py, treize.py et reglages.py demandent le vrai site d'essai."""
import sys, json, pathlib, base64
R = pathlib.Path(sys.argv[1]) / 'public'
N = {'edl': ('Étude de la langue', 23, 2), 'orthographe': ('Orthographe', 12, 2), 'vocabulaire': ('Vocabulaire', 14, 2), 'comprehension': ('Compréhension', 8, 1), 'calcul-mental': ('Calcul mental', 9, 2), 'numeration': ('Numération', 14, 1), 'calcul-pose': ('Calcul posé', 10, 1), 'problemes': ('Résolution de problèmes', 7, 1), 'geometrie': ('Géométrie', 9, 1), 'grandeurs': ('Grandeurs et mesures', 9, 1), 'histoire': ('Histoire', 8, 2), 'geographie': ('Géographie', 4, 2), 'emc': ('EMC', 6, 2)}
M = [('Français', '#1f4fbf', ['dictees', 'edl', 'orthographe', 'vocabulaire', 'comprehension']), ('Mathématiques', '#c62828', ['calcul-mental', 'numeration', 'calcul-pose', 'problemes', 'geometrie', 'grandeurs']), ('Matières à faible horaire', '#2e7d32', ['histoire', 'geographie', 'emc', 'sciences'])]
NIV = {'cm1': ('CM1', '#0f766e', ['edl', 'numeration', 'geometrie', 'histoire']), 'cm2': ('CM2', '#6a3fb5', list(N))}
APPLI = r"""<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Fausse appli</title><body><div id="app"></div><script>
const ORIGINE = 'https://dans-ma-classe.vercel.app', MDP = 'mot de passe de test', D = @@D@@, app = document.querySelector('#app');
const ch = Array.from({ length: D.nb }, (_, k) => [String(k).padStart(D.lg, '0'), `Chapitre ${k}`]);
const doc = D.id === 'histoire' || D.id === 'geographie' || D.id === 'emc';
const T = { '00': '00', '01': '00', '02': '00', 13: '01', 14: '01', 25: '02' };
const ex = D.id === 'histoire' && D.niv === 'CM2' ? Object.keys(T).sort().map((n) => ({ n, chapitre: T[n], titre: 'Exercice' })) : ch.flatMap(([c], i) => Array.from({ length: 6 }, (_, k) => ({ n: String(i * 6 + k + 1).padStart(2, '0'), chapitre: c, titre: 'Exercice' })));
let ouvert = false, projection = false;
const image = () => new Promise((ok) => { const c = Object.assign(document.createElement('canvas'), { width: 900, height: 600 }), x = c.getContext('2d'); x.fillStyle = '#cde'; x.fillRect(0, 0, 900, 600); x.fillStyle = '#235'; x.fillRect(200, 150, 500, 300); c.toBlob(ok, 'image/png'); });
const titre = (c) => ch.find((x) => x[0] === c)?.[1];
const A = {
  bonjour: () => ({ ok: true, chapitres: ch, protege: true, projection: !doc, reelle: false, reglable: true }),
  deverrouiller: async (d) => { await new Promise((r) => setTimeout(r, 120)); ouvert = d.mdp === MDP; return ouvert ? { ok: true, exercices: ex } : { ok: false, raison: 'mdp' }; },
  exercice: async (d) => { if (!ouvert) return { ok: false, raison: 'verrou' }; if (!ex.some((x) => x.n === d.n)) return { ok: false, raison: 'introuvable' };
    if (!doc) return { ok: true, fiche: { html: `<article class="xex"><p class="xcons">Consigne de l’exercice ${d.n}, en ${D.niv}.</p><ol class="xql">${'<li>Calcule 12 × 4, puis écris la réponse en lettres.</li>'.repeat(4)}</ol></article>`, css: '', police: 'Andika', taille: 16, interligne: '1.4', parents: [] } };
    return { ok: true, exercice: { n: d.n, titre: 'Identifier', consigne: `Observe le document, en ${D.niv}.`, docs: [{ image: await image(), legende: 'Un document.', alt: 'Document' }], blocs: [{ titre: '', items: [{ q: 'Que montre ce document ?', c: 'Une scène.' }, { q: 'Justifie ta réponse avec deux détails précis du document.', c: 'Deux détails.' }] }], aide: null } }; },
  ouvrir: (d) => { if (!titre(d.chapitre)) return { ok: false, raison: 'introuvable' }; document.body.className = d.mode === 'classe' ? 'tni-play' : ''; app.innerHTML = `<h1>${titre(d.chapitre)}</h1><p>${d.mode}</p>`; return { ok: true }; },
  regler: (d) => { app.innerHTML = `<h1>Réglages : ${titre(d.chapitre)}</h1><button id="launch">Lancer</button>`; return { ok: true }; }, reglages: () => ({ ok: true, reglages: null, resume: '' }),
  projeter: (d) => { projection = true; document.body.className = 'tni-play'; app.innerHTML = `<h1 tabindex="0">Exercice ${d.n}, ${D.niv}</h1>`; return { ok: true }; }, ranger: () => { projection = false; document.body.className = ''; return { ok: true }; },
};
addEventListener('message', async (e) => { const d = e.data; if (e.source !== parent || e.origin !== ORIGINE || d?.source !== 'dans-ma-classe' || !Object.hasOwn(A, d.type)) return; parent.postMessage({ source: 'pont-prof', v: 1, id: d.id, type: d.type, ...await A[d.type](d) }, ORIGINE); });
addEventListener('keydown', (e) => { const t = { ArrowLeft: 'avant', ArrowRight: 'apres', Escape: 'quitter' }[e.key]; if (projection && t) parent.postMessage({ source: 'pont-prof', v: 1, id: 0, type: 'touche', touche: t }, ORIGINE); });
</script></body></html>"""
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
(R / 'logos').mkdir(parents=True, exist_ok=True)
for a in [x for m in M for x in m[2]]: (R / f'logos/{a}.png').write_bytes(PNG)
for n, (nom, _, L) in NIV.items():
    for a in L: d = R / n / a; d.mkdir(parents=True, exist_ok=True); (d / 'index.html').write_text(APPLI.replace('@@D@@', json.dumps({'id': a, 'nom': N[a][0], 'nb': N[a][1], 'lg': N[a][2], 'niv': nom}, ensure_ascii=False)), encoding='utf8')
(R / 'catalogue.json').write_text(json.dumps({'v': 1, 'site': 'cycle3', 'nom': 'Écosystème DMC! Cycle 3', 'coffreCommun': True, 'niveaux': [{'id': n, 'nom': nom, 'couleur': c, 'matieres': [{'nom': m, 'couleur': k, 'applis': [{'id': a, 'nom': N[a][0] if a in N else a.capitalize(), 'logo': f'logos/{a}.png', 'url': f'{n}/{a}/' if a in L else None} for a in l]} for m, k, l in M]} for n, (nom, c, L) in NIV.items()]}, ensure_ascii=False), encoding='utf8')
print('✓ faux site :', R)
