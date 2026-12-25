#!/usr/bin/env python3
"""Le trousseau avec plusieurs applis : HISTOIRE=… APPLIS=… python3 tests/trousseau.py [captures]"""
import sys, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, sert
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
L = ['orthographe', 'geometrie', 'histoire', 'emc']; TR = 'quatre mots sans rapport'; M = lambda a: 'apercu-histoire-cm2' if a == 'histoire' else f'motdepasse-{a}'
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)))
    pret = lambda: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=L, timeout=60000)
    p.goto(DMC); pret(); p.click('#trousseau'); C = p.locator('#serrure input[type=password]'); C.nth(0).fill(TR); C.nth(1).fill(TR); p.screenshot(path=CAP / '1-creer.png'); p.click('#serrure .btn:has-text("Créer")')
    for a in L: h = f'#serrure [data-a={a}]'; p.wait_for_selector(h); p.fill(f'{h} input', M(a)); p.click(f'{h} .btn:not(.oeil)'); expect(p.locator(h)).to_contain_text('✓', timeout=30000)
    p.screenshot(path=CAP / '2-ranger.png'); p.wait_for_timeout(300); t(p.locator('#cadres iframe').count() <= 4, 'applis hors menu refermées'); t('(4)' in p.locator('#trousseau').inner_text(), 'quatre mots de passe rangés'); t(not any(M(a) in p.evaluate("JSON.stringify({...localStorage})") for a in L), 'rien en clair')
    ex = {}
    p.goto('about:blank'); p.goto(DMC); pret(); p.click('#trousseau'); p.fill('#serrure .cle input', TR); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_selector('#serrure', state='hidden', timeout=20000)
    for a in L:
        p.click('[data-sec=e] .ajout'); p.click(f'#choix [data-a="{a}"]'); p.click('#choix [data-c] >> nth=0'); p.wait_for_selector('#exos [data-n]', timeout=30000); p.click('#exos [data-n] >> nth=0'); p.click('#choix [data-f]')
    t(p.locator('[data-demi=matin] [data-sec=e] li').count() == 4, 'quatre matières choisies sans autre mot de passe')
    p.reload(); pret(); p.evaluate("window.print = () => dispatchEvent(new Event('beforeprint'))"); p.click('#pdf'); t(p.locator('#serrure input').count() == 1, 'une seule question pour quatre applis'); p.screenshot(path=CAP / '3-ouvrir.png')
    p.fill('#serrure .cle input', TR); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_timeout(150); p.screenshot(path=CAP / '4-ouverture.png'); expect(p.locator('#toast')).to_contain_text('fenêtre d’impression', timeout=60000); t(p.locator('#papier .pex').count() == 4, 'PDF des quatre matières')
    # Une appli a changé de mot de passe : le trousseau a l'ancien
    p.evaluate("""async (tr) => { const T = await import('/js/trousseau.js'); localStorage.setItem('dans-ma-classe:trousseau', JSON.stringify(await T.retenir('emc', 'ancien-mot-de-passe'))); }""", TR)
    p.reload(); pret(); p.click('#pdf'); p.fill('#serrure .cle input', TR); p.click('#serrure .cle .btn:not(.oeil)'); h = '#serrure [data-a=emc]'; expect(p.locator(h)).to_contain_text('a changé', timeout=60000); p.fill(f'{h} input', M('emc')); p.click(f'{h} .btn:not(.oeil)'); p.wait_for_selector('#serrure', state='hidden', timeout=30000)
    p.reload(); pret(); p.click('#ouvrir'); p.fill('#serrure .cle input', TR); p.click('#serrure .cle .btn:not(.oeil)'); expect(p.locator('#serrure .ok')).to_have_count(4, timeout=60000); t(True, 'nouveau mot de passe retenu'); t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
