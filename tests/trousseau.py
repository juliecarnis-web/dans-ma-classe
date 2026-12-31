#!/usr/bin/env python3
"""Un seul mot de passe pour tout le site, et reprise d'un ancien trousseau : ESSAI=… MDP=… python3 tests/trousseau.py [captures]"""
import sys, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, MDP, sert, lancer
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
L = ['orthographe', 'geometrie', 'histoire', 'emc']; TR = 'quatre mots sans rapport'
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
with sync_playwright() as pw:
    b = lancer(pw); c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert); c.add_init_script("window.print = () => dispatchEvent(new Event('beforeprint'))"); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)))
    chap = lambda a: p.evaluate("a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a)).chapitres[0][0]", a)
    pret = lambda: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=L, timeout=60000)
    ouvrir = lambda m, z='#serrure': (p.fill(f'{z} .cle .clel input', m), p.click(f'{z} .cle .btn:not(.oeil)'))
    p.goto(DMC); pret()
    # ── Sans trousseau : un mot de passe, une fois
    p.evaluate("m => { location.hash = '#m=l:emc.01;x:' + m }", ','.join(f'{a}.{chap(a)}.p.01' for a in L)); p.wait_for_timeout(300)
    t('Déverrouiller (1)' in p.locator('#ouvrir').inner_text(), 'quatre applis au menu, un seul mot de passe annoncé'); p.click('#ouvrir'); t(p.locator('#serrure .clel input').count() == 1 and 'Écosystème DMC! Cycle 3' in p.locator('#serrure label[for]').inner_text(), 'une seule question, au nom du site'); p.screenshot(path=CAP / '1-mot-de-passe.png')
    ouvrir('mauvais-mot-de-passe'); expect(p.locator('#serrure .cmsg')).to_contain_text('incorrect', timeout=30000); t(True, 'mauvais mot de passe refusé')
    ouvrir(MDP); expect(p.locator('#serrure .ok')).to_contain_text('ouvertes', timeout=60000); p.screenshot(path=CAP / '2-ouvertes.png'); p.click('#serrure [data-f]'); t('déverrouillées' in p.locator('#ouvrir').inner_text(), 'les quatre applis sont ouvertes')
    p.click('[data-sec=e] .ajout'); p.click('#choix [data-a=edl]'); p.click('#choix [data-c] >> nth=0'); t(p.locator('#choix input').count() == 0, 'une cinquième appli : rien à taper'); p.wait_for_selector('#exos [data-n]', timeout=30000); p.click('#choix [data-f]')
    t(MDP not in p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href])"), 'mot de passe écrit nulle part')
    p.click('#fermer'); t(p.locator('#cadres iframe').count() == 0 and 'Déverrouiller (1)' in p.locator('#ouvrir').inner_text(), 'tout verrouiller'); p.click('#ouvrir'); t(p.locator('#serrure .clel input').count() == 1, 'verrouillé : le mot de passe est redemandé'); p.click('#serrure [data-f]')
    # ── Un ancien trousseau, avec un mot de passe par ancien site
    p.evaluate("""async (tr) => { const T = await import('/js/trousseau.js'); localStorage.setItem('dans-ma-classe:trousseau', JSON.stringify(await T.creer(tr, { orthographe: 'ancien-1', geometrie: 'ancien-2', histoire: 'ancien-3', emc: 'ancien-4' }))); T.fermer(); }""", TR)
    p.reload(); pret(); p.click('#ouvrir'); ouvrir(TR); expect(p.locator('#serrure')).to_contain_text('plus qu’un seul mot de passe', timeout=30000); p.screenshot(path=CAP / '3-ancien-trousseau.png'); t('(0)' in p.locator('#trousseau').inner_text(), 'les anciens mots de passe ne comptent plus')
    ouvrir(MDP); expect(p.locator('#serrure .ok')).to_contain_text('ouvertes', timeout=60000); p.click('#serrure [data-f]'); t('(1)' in p.locator('#trousseau').inner_text(), 'le nouveau mot de passe est rangé')
    p.click('#trousseau'); expect(p.locator('#serrure [data-a=site-cycle3]')).to_contain_text('✓'); t(p.locator('#serrure .serrures li').count() == 1 and 'anciens sites (4)' in p.locator('#serrure').inner_text(), 'trousseau : une ligne pour le site, les quatre anciens signalés'); p.screenshot(path=CAP / '4-trousseau.png')
    p.click('#serrure [data-v]'); expect(p.locator('#serrure [data-v]')).to_have_count(0); t(p.locator('#serrure [data-a=site-cycle3]').inner_text().startswith('✓'), 'anciens retirés, le nouveau reste'); p.click('#serrure [data-f]')
    t(not any(x in p.evaluate("JSON.stringify({...localStorage})") for x in [MDP, TR, 'ancien-1']), 'rien en clair')
    p.reload(); pret(); p.click('#projeter'); t(p.locator('#serrure .clel input').count() == 1, 'une seule question'); ouvrir(TR); p.wait_for_selector('.s-apprendre', timeout=60000); t(True, 'le trousseau ouvre tout et la projection démarre'); p.click('#pqu')
    # ── Le mot de passe du site a changé : le trousseau a l'ancien
    p.evaluate("""async () => { const T = await import('/js/trousseau.js'); localStorage.setItem('dans-ma-classe:trousseau', JSON.stringify(await T.retenir('site-cycle3', 'ancien-mot-de-passe'))); }""")
    p.reload(); pret(); p.click('#ouvrir'); ouvrir(TR); expect(p.locator('#serrure')).to_contain_text('a changé', timeout=60000); ouvrir(MDP); expect(p.locator('#serrure .ok')).to_contain_text('ouvertes', timeout=60000)
    p.reload(); pret(); p.click('#ouvrir'); ouvrir(TR); expect(p.locator('#serrure .ok')).to_contain_text('ouvertes', timeout=60000); t(True, 'nouveau mot de passe retenu'); t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
