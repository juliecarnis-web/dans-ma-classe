#!/usr/bin/env python3
"""Test de positionnement, papiers et pages du modelage, mot de passe retenu : ESSAI=<faux site> python3 tests/positionnement.py [captures]"""
import sys, tempfile, pathlib
from playwright.sync_api import sync_playwright
from serveur import DMC, MDP, sert, lancer
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
with sync_playwright() as pw:
    b = lancer(pw); c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)))
    pret = lambda: p.wait_for_function("['geometrie', 'histoire'].every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", timeout=60000)
    menu = lambda: p.evaluate("JSON.parse(localStorage.getItem('dans-ma-classe:menu')).matin")
    M = '[data-demi=matin] '
    p.goto(DMC); pret()
    # ── Le sélecteur, juste au-dessus du modelage
    B = lambda s: p.locator(f'{M}[data-sec={s}]').bounding_box(); a, m = B('p'), B('m')
    t(a['x'] == m['x'] and 0 < m['y'] - a['y'] - a['height'] < 40, 'le positionnement est juste au-dessus du modelage'); p.screenshot(path=CAP / '1-accueil.png', full_page=True)
    p.click(M + '[data-sec=p] .ajout'); p.click('#choix [data-a=geometrie]'); p.click('#choix [data-c="2"]')
    t('Test de positionnement' in p.locator('#choixt').inner_text(), 'titre du choix'); p.click('#choix [data-q]')
    q = menu()['p']; t(len(q) == 1 and q[0]['t'] == 'c' and q[0]['c'] == '2' and 'r' in q[0], f'QCM ajouté {q}'); t(p.locator('#choix [data-q]').get_attribute('aria-pressed') == 'true', 'QCM : bouton enfoncé')
    p.fill('#choix .cle .clel input', MDP); p.click('#choix .cle .btn:not(.oeil)'); p.wait_for_selector('#choix [data-n]'); p.screenshot(path=CAP / '2-choix.png'); p.locator('#choix [data-n]').first.click()
    t([x['t'] for x in menu()['p']] == ['c', 'p'], 'exercice du manuel ajouté'); p.click('#choix [data-qr]'); p.wait_for_selector('#reglage iframe'); p.wait_for_selector('#reglage [data-o]:not([disabled])'); p.click('#reglage [data-o]'); p.wait_for_timeout(300)
    t([x['t'] for x in menu()['p']] == ['c', 'p'] and 'r' in menu()['p'][0], 'régler ne double pas le QCM'); p.click('#choix [data-f]'); T = p.locator(M + '[data-sec=p] .items').inner_text(); t('QCM · 8 questions' in T and 'Exercice du manuel' in T, 'carte du test')
    t('2 dans le test' in p.locator('#resume').inner_text(), 'résumé')
    # ── Lien, puis projection : positionnement (QCM, exercice), puis modelage
    p.evaluate("m => { const j = JSON.parse(localStorage.getItem('dans-ma-classe:menu')); location.hash = m }", '#m=e:histoire.00.02;p:geometrie.2.c.' + menu()['p'][0]['r'] + ',geometrie.2.p.13;m:geometrie.2.13'); p.wait_for_timeout(300); t(len(menu()['p']) == 2, 'lien relu')
    p.click('#projeter'); p.wait_for_timeout(300)
    if p.locator('#serrure[open]').count():
        for f in p.locator('#serrure .clel input').all(): f.fill(MDP); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_timeout(600)
    p.wait_for_selector('.cahier'); p.keyboard.press('ArrowRight'); p.wait_for_selector('.s-classe iframe'); t('Positionnement · QCM' in p.locator('#pti').inner_text(), 'écran du QCM'); p.wait_for_timeout(500)
    p.click('#pap'); p.wait_for_timeout(700); t('Positionnement · Exercice' in p.locator('#pti').inner_text() and 'Géométrie' in p.locator('#pti').inner_text(), 'écran de l’exercice'); p.click('#pap')
    # ── Papiers et pages du modelage
    p.wait_for_selector('.s-modelage .fiche'); p.wait_for_timeout(300)
    encre = lambda: p.evaluate("() => { const c = document.querySelector('.feuillet canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; }")
    fond = lambda: p.evaluate("() => { const s = document.querySelector('.fond svg'); return [!!s.querySelector('line.gl'), !!s.querySelector('pattern'), s.querySelectorAll('line').length] }")
    def trace(dy=0):
        f = p.locator('.feuillet').bounding_box(); p.mouse.move(f['x'] + 120, f['y'] + 120 + dy); p.mouse.down(); p.mouse.move(f['x'] + 320, f['y'] + 180 + dy, steps=6); p.mouse.up(); p.wait_for_timeout(80)
    page = lambda: p.locator('.tourne output').inner_text(); S = '.papier select'
    t(fond()[0] and page() == '1 / 1', 'une page de Seyès au départ'); trace(); e1 = encre(); t(e1 > 100, 'le stylo écrit'); p.screenshot(path=CAP / '3-seyes.png')
    p.select_option(S, 'points'); t(fond() == [False, True, 0] and encre() == e1, 'papier pointé : les tracés restent'); p.screenshot(path=CAP / '4-points.png')
    p.select_option(S, 'blanc'); t(fond() == [False, False, 0], 'papier blanc'); p.select_option(S, 'carreaux'); t(fond()[2] > 20 and not fond()[0], 'petits carreaux'); p.screenshot(path=CAP / '5-carreaux.png'); p.select_option(S, 'points')
    p.click('[data-tp="1"]'); t(page() == '2 / 2' and encre() == 0 and fond()[1], 'page tournée : neuve, même papier'); p.select_option(S, 'seyes'); trace(60); trace(120); e2 = encre(); t(e2 > e1, 'on écrit sur la page 2')
    p.click('[data-tp="-1"]'); t(page() == '1 / 2' and encre() == e1 and fond()[1], 'retour : page 1, ses tracés et son papier'); p.click('[data-tp="1"]'); t(encre() == e2 and fond()[0], 'page 2 retrouvée')
    p.click('.stylo [data-o=annuler]'); t(0 < encre() < e2, 'annuler : sur cette page seulement'); p.click('.stylo [data-o=effacer]'); t(encre() == 0, 'tout effacer'); p.click('[data-tp="-1"]'); t(encre() == e1, 'la page 1 n’est pas effacée')
    p.click('[data-tp="1"]'); p.click('[data-tp="1"]'); t(page() == '3 / 3', 'troisième page'); p.click('[data-tp="-1"]'); t(page() == '2 / 2', 'page vide retirée en revenant'); p.click('[data-tp="-1"]')
    p.keyboard.press('ArrowLeft'); p.wait_for_timeout(500); p.click('#pap'); p.wait_for_selector('.s-modelage .fiche'); t(page() == '1 / 2' and encre() == e1, 'pages gardées en changeant d’écran')
    p.click('#pfs'); p.wait_for_timeout(300)
    for w, h in ((1024, 768), (1280, 720), (1920, 1080)):
        p.set_viewport_size({'width': w, 'height': h}); p.wait_for_timeout(250); f = p.locator('.feuillet').bounding_box(); t(p.evaluate("document.querySelector('.mcah').scrollWidth <= document.querySelector('.mcah').clientWidth + 1") and f['height'] > h * .5, f'modelage {w} × {h} : cahier {round(f["height"])} px'); p.screenshot(path=CAP / f'6-modelage-{w}.png')
    p.set_viewport_size({'width': 1366, 'height': 768}); p.click('#pqu')
    # ── Mot de passe : oublié par défaut, retenu si la case est cochée
    p.reload(); pret(); p.wait_for_timeout(500); t('Déverrouiller' in p.locator('#ouvrir').inner_text(), 'sans la case : tout est oublié'); p.click('#ouvrir'); t(not p.locator('[data-reste]').is_checked() and p.locator('.avis').is_hidden(), 'case décochée au départ')
    p.check('[data-reste]'); t(p.locator('.avis').is_visible(), 'avertissement'); p.screenshot(path=CAP / '7-case.png'); p.fill('#serrure .clel input', 'faux'); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_selector('.cmsg:has-text("incorrect")'); t(p.evaluate("localStorage.getItem('dans-ma-classe:memoire')") in (None, 'null'), 'mot de passe faux : rien de retenu')
    p.fill('#serrure .clel input', MDP); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_function("(JSON.parse(localStorage.getItem('dans-ma-classe:memoire')) ?? {}).v === 1"); t(MDP not in p.evaluate("JSON.stringify(localStorage)"), 'jamais en clair')
    x = p.evaluate("async () => { const d = await new Promise((ok) => { const r = indexedDB.open('dans-ma-classe', 1); r.onsuccess = () => ok(r.result); }), k = await new Promise((ok) => { const r = d.transaction('cles').objectStore('cles').get('cle'); r.onsuccess = () => ok(r.result); }); d.close(); return [k.extractable, await crypto.subtle.exportKey('raw', k).then(() => 'lue', () => 'refusée')]; }"); t(x == [False, 'refusée'], f'clé illisible {x}')
    p.reload(); p.wait_for_function("document.querySelector('#ouvrir')?.textContent.includes('déverrouillées')", timeout=30000); t(True, 'actualisation : tout se rouvre seul'); t('retenu' in p.locator('#cles').inner_text(), 'c’est écrit sur la page'); p.screenshot(path=CAP / '8-retenu.png')
    p.click('#projeter'); p.wait_for_selector('.cahier'); t(p.locator('#serrure[open]').count() == 0, 'projeter sans rien taper'); p.click('#pqu')
    p.click('#fermer'); p.wait_for_timeout(300); p.reload(); pret(); p.wait_for_timeout(500); t('Déverrouiller' in p.locator('#ouvrir').inner_text() and p.evaluate("localStorage.getItem('dans-ma-classe:memoire')") == 'null', '« Tout verrouiller et oublier » : redemandé')
    # ── Avec un trousseau
    p.click('#trousseau'); [f.fill('quatre mots sans rapport') for f in p.locator('#serrure .clel input').all()] if p.locator('#serrure .clel input').count() == 2 else p.locator('#serrure form input').evaluate_all("l => l.forEach(i => { i.value = 'quatre mots sans rapport'; })"); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_selector('#serrure .serrures li'); p.locator('#serrure .serrures input').first.fill(MDP); p.locator('#serrure .serrures .btn:not(.oeil)').first.click(); p.wait_for_selector('#serrure .ok'); p.reload(); pret(); p.click('#ouvrir'); p.fill('#serrure .clel input', 'quatre mots sans rapport'); p.check('[data-reste]'); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_function("(JSON.parse(localStorage.getItem('dans-ma-classe:memoire')) ?? {}).v === 1")
    p.reload(); p.wait_for_function("document.querySelector('#ouvrir')?.textContent.includes('déverrouillées')", timeout=30000); t(True, 'trousseau retenu : tout se rouvre seul')
    # ── Deux niveaux
    p.click('#maclasse [data-niv=cm1]'); p.wait_for_timeout(500); p.click(M + '[data-sec=p] .pourtous'); p.click('#choix [data-a=geometrie]'); p.click('#choix [data-c="3"]'); p.wait_for_selector('#choix .colonne[data-n=cm1] [data-q]'); p.click('#choix .colonne[data-n=cm1] [data-q]'); p.click('#choix .colonne[data-n=cm2] [data-q]')
    t(sorted(x['a'] for x in menu()['p'] if x['c'] == '3') == ['geometrie', 'geometrie@cm1'], 'deux niveaux : chacun son QCM'); p.screenshot(path=CAP / '9-niveaux.png')
    t(not E, f'erreurs JS : {E}'); b.close()
print(f'✓ {ok} contrôles réussis, {len(rates)} échec(s). Captures : {CAP}'); sys.exit(bool(rates))
