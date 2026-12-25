#!/usr/bin/env python3
"""« En classe » avec ses réglages, dans les 13 applis : HISTOIRE=… APPLIS=… python3 tests/reglages.py [captures]
Pour chaque activité proposée par l'appli : réglages choisis dans le menu, retrouvés à la projection, par le lien, puis modifiés pendant la séance."""
import os, sys, tempfile, pathlib
from playwright.sync_api import sync_playwright
from serveur import DMC, HOTES, sert
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); SEUL = os.environ['SEUL'].split(',') if os.environ.get('SEUL') else list(HOTES)
W, H = (int(x) for x in os.environ.get('TAILLE', '1280x720').split('x')); ok, rates = 0, []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
ACT = '#app .chip[data-g="mode"], #app .chip[data-act], #app .field .chip[data-mode="pose"], #app .field .chip[data-mode="qcm"]'
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for a in SEUL:
        c = b.new_context(viewport={'width': W, 'height': H}, locale='fr-FR', permissions=['clipboard-read', 'clipboard-write']); c.route('**/*', sert); p = c.new_page(); E = []
        p.on('pageerror', lambda e: E.append(str(e))); p.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and E.append(m.text[:200]))
        p.goto(DMC); p.wait_for_function("a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').reglable === true", arg=a, timeout=40000)
        cadre = lambda sel: p.locator(f'{sel} iframe').element_handle().content_frame()
        p.click('[data-sec=x] .ajout'); p.click(f'#choix [data-a="{a}"]'); p.click('#choix [data-c] >> nth=1')
        def ouvre(): p.click('#choix [data-t]'); p.wait_for_selector('#reglage [data-o]:not([disabled])', timeout=30000); p.wait_for_timeout(200); return cadre('.cadrereg')
        f = ouvre(); acts = f.evaluate(f"[...document.querySelectorAll(`{ACT}`)].map(e => e.textContent)"); t(len(acts) >= 2, f'{a} : activités {acts}')
        d = f.evaluate("[document.documentElement.scrollWidth - innerWidth, !!document.querySelector('#launch, #go')?.offsetParent]"); t(d[0] <= 1 and not d[1], f'{a} : écran de réglages {d}'); p.screenshot(path=CAP / f'{a}-reglages.png')
        p.click('#reglage [data-o]'); p.wait_for_selector('#reglage', state='hidden')
        for k in range(1, len(acts)):
            f = ouvre(); f.locator(ACT).nth(k).click(); p.wait_for_timeout(200)
            n = f.locator('[data-n="1"], [data-lv="3"]'); 
            if n.count(): n.first.click()
            p.click('#reglage [data-o]'); p.wait_for_timeout(150); t(p.locator('#reglage[open]').count() == 0, f'{a} : {acts[k]} enregistré ({p.locator("#reglage [role=status]").inner_text() if p.locator("#reglage[open]").count() else ""})')
            if p.locator('#reglage[open]').count(): p.click('#reglage [data-f]')
        p.click('#choix [data-f]'); l = p.locator('[data-sec=x] .regl').all_inner_texts(); t(len(l) == len(acts) - 1 and all(acts[k + 1].strip()[:12] in x for k, x in enumerate(l)), f'{a} : résumés {l}')
        p.click('#lien'); url = p.input_value('#lienvu'); av = p.evaluate("localStorage.getItem('dans-ma-classe:menu')"); p.evaluate("localStorage.removeItem('dans-ma-classe:menu')"); p.goto('about:blank'); p.goto(url); p.wait_for_timeout(300); t(p.evaluate("localStorage.getItem('dans-ma-classe:menu')") == av, f'{a} : le lien garde les réglages ({len(url)} caractères)')
        p.wait_for_function("a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').reglable === true", arg=a, timeout=40000); p.click('#projeter'); vus = []
        for k in range(len(acts)):
            if k: p.click('#pap')
            p.wait_for_function("!document.querySelector('.s-classe .charge') && document.querySelector('.s-classe iframe')", timeout=30000); p.wait_for_timeout(500); f = cadre('.s-classe')
            t(f.evaluate("document.body.classList.contains('tni-play') && document.documentElement.scrollHeight <= innerHeight + 2"), f'{a} : {acts[k]} lancé sans défilement'); vus.append(f.evaluate("document.querySelector('#app').innerText.slice(0, 400)")); p.screenshot(path=CAP / f'{a}-act{k}.png')
        t(len(set(vus)) == len(vus), f'{a} : activités différentes')
        p.click('#prg'); f.wait_for_selector('#launch, #go'); p.wait_for_timeout(300); f.locator('#launch, #go').first.click(); p.wait_for_timeout(500); t(f.evaluate("document.body.classList.contains('tni-play')"), f'{a} : ⚙ pendant la séance'); t(p.evaluate("!!document.fullscreenElement"), f'{a} : le plein écran reste'); p.click('#pqu')
        p.click('[data-sec=x] [data-g="1"]'); p.wait_for_selector('#reglage [data-o]:not([disabled])', timeout=30000); f = cadre('.cadrereg'); t(f.locator(ACT).nth(1).get_attribute('aria-pressed') == 'true', f'{a} : réglages retrouvés'); p.click('#reglage [data-o]'); p.wait_for_timeout(200); t(p.evaluate("localStorage.getItem('dans-ma-classe:menu')") == av, f'{a} : inchangés après relecture')
        t(not E, f'{a} : 0 erreur JS {E[:3]}'); c.close(); print('·', a, acts, len(url), flush=True)
    b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
