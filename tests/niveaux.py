#!/usr/bin/env python3
"""Plusieurs niveaux, avec de faux CM1 (npm run nouveau -- numeration cm1, geometrie, edl, histoire) : ESSAI=… MDP=… python3 tests/niveaux.py [captures]"""
import sys, json, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, SITE, SITES, MDP, sert, lancer
from urllib.parse import urlparse
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
with sync_playwright() as pw:
    b = lancer(pw)
    def neuf(w=1366, h=768, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', **k); c.route('**/*', sert); c.add_init_script("window.print = () => dispatchEvent(new Event('beforeprint'))"); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); return c, p
    pret = lambda p, *l: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=list(l), timeout=60000)
    menu = lambda p: json.loads(p.evaluate("localStorage.getItem('dans-ma-classe:menu')"))['matin']
    adresses = lambda p, z: p.locator(f'{z} iframe').evaluate_all('l => l.map(f => new URL(f.src).pathname)')
    coches = lambda p: p.locator('#maclasse [aria-pressed=true]').all_inner_texts()
    # ── Un seul niveau ouvert (la situation d'aujourd'hui) : rien de plus à l'écran
    c, p = neuf(); V = json.loads((SITES[urlparse(SITE).hostname] / 'catalogue.json').read_text(encoding='utf8'))
    for m in V['niveaux'][0]['matieres']:
        for a in m['applis']: a['url'] = None
    c.route(SITE + '/catalogue.json', lambda r: r.fulfill(status=200, body=json.dumps(V), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
    p.add_init_script("if (!localStorage.getItem('dans-ma-classe:menu')) localStorage.setItem('dans-ma-classe:menu', JSON.stringify({ e: [{ a: 'histoire', c: '01', n: '13' }], m: [], l: [{ a: 'comprehension', c: '04' }], x: [] }))")
    p.goto(DMC); pret(p, 'histoire'); t([p.locator(f'#maclasse [data-niv={n}]').is_enabled() for n in ('cp', 'ce1', 'ce2', 'cm1', 'cm2')] == [False] * 4 + [True] and p.locator('#maclasse small').count() == 4 and p.locator('.niv, .colonne').count() == 0, 'CM2 seul écrit : les autres niveaux sont grisés, « Bientôt »'); t(menu(p)['e'] == [{'a': 'histoire', 'c': '01', 'n': '13'}] and menu(p)['l'] == [{'a': 'comprehension', 'c': '3'}], 'ancien menu enregistré : repris, en CM2'); c.close()
    # ── CM1 presque vide : seulement Numération. Rien n'est pris en CM2 à la place
    c, p = neuf(); V['niveaux'][0]['matieres'][1]['applis'] = [{**a, 'url': 'cm1/numeration/'} if a['id'] == 'numeration' else a for a in V['niveaux'][0]['matieres'][1]['applis']]
    c.route(SITE + '/catalogue.json', lambda r: r.fulfill(status=200, body=json.dumps(V), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
    p.goto(DMC + '/#m=l:edl@cm1.01'); pret(p, 'edl'); t(p.locator('#maclasse [data-niv=cm1]').is_enabled() and 'Introuvable' in p.locator('[data-sec=l] li').first.inner_text() and p.evaluate("async () => (await import('/js/catalogue.js')).appliDe('edl@cm1').url") is None, 'appli pas encore écrite en CM1 : introuvable, jamais remplacée par celle de CM2')
    p.click('#maclasse [data-niv=cm1]'); p.click('#maclasse [data-niv=cm2]'); p.click('[data-sec=e] .ajout'); t(p.locator('#choix [data-a]').evaluate_all('l => l.map(e => e.dataset.a)') == ['numeration@cm1'], 'classe de CM1 : seulement ce qui est écrit pour le CM1'); c.close()
    # ── CM1 et CM2 ouverts
    c, p = neuf(); p.goto(DMC); pret(p, 'histoire', 'numeration'); t(p.locator('#maclasse').is_visible() and coches(p) == ['CM2'], '« Ma classe » : CM2 au départ')
    p.wait_for_timeout(800); t(not any('/cm1/' in f.url for f in p.frames) and p.evaluate("Object.keys(localStorage).every(k => !k.includes('@'))"), 'les applis de CM1 ne sont pas chargées pour rien')
    p.click('[data-sec=e] .ajout'); p.click('#choix [data-a=numeration]'); p.click('#choix [data-c] >> nth=0'); p.fill('#choix .cle .clel input', MDP); p.click('#choix .cle .btn:not(.oeil)'); p.wait_for_selector('#exos [data-n]', timeout=30000); p.click('#exos [data-n] >> nth=0'); p.click('#choix [data-f]')
    p.click('#maclasse [data-niv=cm2]'); t(coches(p) == ['CM2'], 'une classe garde au moins un niveau'); p.click('#maclasse [data-niv=cm1]'); p.click('#maclasse [data-niv=cm2]'); pret(p, 'numeration@cm1', 'histoire@cm1'); t(p.locator('.items .niv').all_inner_texts() == ['CM2'], 'classe de CM1 : l’élément de CM2 reste, avec son étiquette')
    p.click('[data-sec=e] .ajout'); t(p.locator('#choix [data-a]').count() == 4 and 'CM1' in p.locator('#choixt').inner_text(), 'choix : seulement les applis de CM1'); p.screenshot(path=CAP / '1-choix-cm1.png')
    p.click('#choix [data-a="numeration@cm1"]'); p.click('#choix [data-c] >> nth=0'); t(p.locator('#choix input').count() == 0, 'même site : le mot de passe déjà donné suffit'); p.wait_for_selector('#exos [data-n]', timeout=30000); t(p.locator('#exos [aria-pressed=true]').count() == 0, 'l’exercice choisi en CM2 n’est pas coché en CM1'); p.click('#exos [data-n] >> nth=0'); p.click('#choix [data-f]')
    M = menu(p)['e']; t([i['a'] for i in M] == ['numeration', 'numeration@cm1'] and M[0]['n'] == M[1]['n'], f'le même numéro à deux niveaux {M}'); t(sorted(adresses(p, '#cadres')) == ['/cm1/numeration/', '/cm2/numeration/'], 'les deux Numération sont ouvertes séparément')
    p.screenshot(path=CAP / '2-menu.png')
    # Histoire : 6 exercices de test en CM2, ceux du faux CM1 sont différents
    n = p.evaluate("""async (m) => { const P = await import('/js/pont.js'), K = await import('/js/catalogue.js'); for (const a of ['histoire', 'histoire@cm1']) await P.deverrouiller(K.appliDe(a), m); const r = ['histoire', 'histoire@cm1'].map((a) => P.exercicesDe(a).length); const x = await P.exercice('histoire', '13'), y = await P.exercice('histoire@cm1', '13'); return [...r, x.consigne === y.consigne]; }""", MDP); t(n[0] == 6 and n[1] > 6 and n[2] is False, f'chaque niveau donne ses propres exercices {n}')
    # Projection et PDF
    p.evaluate("location.hash = '#m=m:numeration@cm1.0.01;l:histoire@cm1.02,geometrie.1;x:edl@cm1.' + JSON.parse(localStorage.getItem('dans-ma-classe:chap:edl')).chapitres[0][0] + '.c,geometrie@cm1.1.p.01'"); p.wait_for_timeout(400); t(p.locator('[data-sec=l] li').count() == 2, 'une leçon par niveau')
    p.click('#projeter'); p.click('#serrure [data-s]') if p.locator('#serrure[open] [data-s]').count() else None; p.wait_for_selector('.mex .fiche, .mvue', timeout=40000); t('CM1' not in p.locator('#pti').inner_text(), 'titre sans niveau quand c’est celui de la classe')
    p.click('#pap'); p.wait_for_selector('.s-apprendre iframe'); t(adresses(p, '.s-apprendre') == ['/cm1/histoire/'], 'leçon de CM1'); p.click('#pap'); p.wait_for_function("document.querySelectorAll('.s-apprendre iframe').length === 2"); t('/cm2/geometrie/' in adresses(p, '.s-apprendre') and 'CM2' in p.locator('#pti').inner_text(), 'leçon de CM2, niveau écrit dans le titre')
    p.click('#pap'); p.wait_for_function("document.querySelector('.s-classe iframe') && !document.querySelector('.s-classe .charge')", timeout=30000); t(adresses(p, '.s-classe') == ['/cm1/edl/'], '« En classe » de CM1'); p.click('#pap'); p.wait_for_selector('iframe.devant', timeout=40000); t('/cm1/geometrie/' in p.locator('iframe.devant').get_attribute('src'), 'exercice projeté par l’appli de CM1'); p.click('#pqu')
    # Lien, puis navigateur neuf
    p.click('#lien'); lien = p.input_value('#lienvu'); av = menu(p); t('numeration@cm1.0.01' in lien and ',geometrie.1' in lien, f'le niveau est dans le lien {lien}')
    p.reload(); t(coches(p) == ['CM1'], 'ma classe est retenue'); c.close()
    c, p = neuf(); p.goto(lien); pret(p, 'histoire@cm1', 'geometrie'); t(menu(p) == av and p.locator('.perdu').count() == 0, 'le lien recharge le même menu ailleurs'); t(p.locator('.items .niv').count() == 4, 'étiquettes CM1 dans une classe de CM2'); c.close()
    # Ancien lien, et téléphone
    c, p = neuf(390, 800, is_mobile=True, has_touch=True); p.goto(DMC + '/#m=e:histoire.01.13,histoire@cm1.01.13;l:comprehension.01'); pret(p, 'histoire', 'histoire@cm1'); t(menu(p)['l'] == [{'a': 'comprehension', 'c': '0'}] and p.locator('.items .niv').count() == 1, 'ancien lien : CM2'); t(p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'téléphone : rien ne dépasse'); p.screenshot(path=CAP / '3-telephone.png'); c.close()
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
