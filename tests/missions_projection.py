#!/usr/bin/env python3
"""Projeter une mission (vrai module Missions) : ESSAI=… MDP=… python3 tests/missions_projection.py [captures]. TAILLES=1920x1080,1280x720 · TOUTES=1 : les essayer toutes"""
import os, sys, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, MDP, sert, lancer
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
TAILLES = [tuple(int(x) for x in t.split('x')) for t in os.environ.get('TAILLES', '1920x1080,1280x720').split(',')]
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
# Rien ne défile, rien ne dépasse ; la plus petite phrase, en pixels
LISIBLE = """() => { const c = document.querySelector('#tab .sc'), T = [...document.querySelectorAll('#tab section, #tab .papier, #tab .bt, #tab .ph')]; return [c.scrollHeight <= c.clientHeight + 2 && c.scrollWidth <= c.clientWidth + 2 && T.every(e => { const r = e.getBoundingClientRect(); return (e.matches('.ph') ? e.scrollWidth <= e.clientWidth + 1 : e.scrollHeight <= e.clientHeight + 3) && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1; }), Math.min(...[...document.querySelectorAll('#tab .ph')].map(e => parseFloat(getComputedStyle(e).fontSize)))]; }"""
MENU = 'e:edl.01.07;l:histoire.02;t:cm2.edl-00.1-2-3.1...edl~00,cm2.jeu.1-2.2..1'
with sync_playwright() as pw:
    b = lancer(pw)
    for w, h in TAILLES:
        N = f'{w}×{h}'; c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR'); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)))
        p.goto(DMC + '/#m=' + MENU); p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=['edl', 'histoire'], timeout=60000)
        no = lambda: p.locator('#pno').inner_text(); D = p.locator('iframe.devant'); mod = lambda: D.element_handle().content_frame(); pres = lambda s: mod().locator(f'[data-se="{s - 1}"]').get_attribute('aria-pressed') == 'true'
        def attend(): p.wait_for_selector('iframe.devant', timeout=30000); mod().wait_for_selector('#tab .ph'); p.wait_for_timeout(250)
        p.click('#projeter'); t(p.locator('#serrure .clel input').count() == 1, f'{N} : mot de passe demandé avant de projeter'); p.fill('#serrure .cle .clel input', MDP); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_selector('.cahier', timeout=60000)
        L = p.evaluate("async () => (await import('/js/pont.js')).missionsDe('*cm2')"); m1, m2 = (next(m for m in L if m['id'] == i) for i in ('edl-00', 'jeu'))
        t(no() == '1 / 4', f'{N} : les missions après le reste'); p.keyboard.press('ArrowRight'); p.wait_for_selector('.s-apprendre iframe'); p.keyboard.press('ArrowRight'); attend(); r, s = D.bounding_box(), p.locator('#scenes').bounding_box(); t(all(abs(r[k] - s[k]) < 2 for k in r), f'{N} : la mission remplit l’écran, la barre reste visible {r} {s}')
        t(mod().locator('.ph').count() == 3 and pres(1) and m1['niveaux'][0]['phrase'] in mod().locator('.ph').first.text_content().replace('\xa0', '\xa0') and m1['titre'] in p.locator('#pti').inner_text() and p.locator('#pta').is_hidden(), f'{N} : trois niveaux, séance 1, titre dans la barre {p.locator("#pti").inner_text()}'); l = mod().evaluate(LISIBLE); t(l[0] and l[1] >= (38 if w > 1500 else 24), f'{N} : rien ne dépasse, lisible de loin {l}'); p.screenshot(path=CAP / f'{w}-1-mission.png')
        # Au tableau : séance et niveaux ; retrouvés en revenant sur l'écran
        mod().click('[data-se="1"]'); mod().click('[data-vu="2"]'); p.wait_for_timeout(200); p.keyboard.press('ArrowRight'); p.wait_for_function("document.querySelector('#pno').textContent === '4 / 4'"); attend(); t(mod().locator('.ph').count() == 2 and pres(2) and ',' in mod().locator('.papier').inner_text(), f'{N} : → passe à la mission suivante, avec son document'); l = mod().evaluate(LISIBLE); t(l[0], f'{N} : avec un document, rien ne dépasse {l}'); p.screenshot(path=CAP / f'{w}-2-document.png'); t(p.locator('#pap').is_disabled(), f'{N} : dernier écran')
        p.keyboard.press('ArrowLeft'); p.wait_for_function("document.querySelector('#pno').textContent === '3 / 4'"); attend(); t(mod().locator('.ph').count() == 2 and pres(2), f'{N} : ← la première mission, à la séance et aux niveaux laissés'); p.click('#pav'); p.wait_for_function("!document.querySelector('iframe.devant')"); t(no() == '2 / 4' and p.locator('.s-apprendre iframe').is_visible(), f'{N} : ‹ revient à la leçon'); p.click('#pap'); attend()
        # Plein écran, sommaire, quitter
        av = p.evaluate('!!document.fullscreenElement'); mod().click('#pf'); p.wait_for_timeout(400); t(p.evaluate('!!document.fullscreenElement') != av and D.is_visible(), f'{N} : le bouton « Plein écran » du module'); mod().click('#pf'); p.wait_for_timeout(400)
        p.click('#pso'); t('Mission · ' + m2['titre'] in p.locator('#somm').inner_text(), f'{N} : sommaire'); p.click('#somf'); mod().click('#pq'); p.wait_for_selector('.carte'); t('Mission rangée' in p.locator('.carte').inner_text() and D.count() == 0, f'{N} : Quitter'); p.click('.carte [data-f=re]'); attend(); t(mod().locator('.ph').count() == 2, f'{N} : revoir la mission'); mod().click('[data-mn="30"]'); p.wait_for_timeout(700); t(mod().locator('#ch').inner_text().startswith(('29:', '30:')), f'{N} : minuteur')
        p.evaluate("document.fullscreenElement ? document.exitFullscreen() : null"); p.wait_for_timeout(400)
        if p.locator('#projection').is_visible(): (mod().locator('body').press('Escape') if D.count() else p.keyboard.press('Escape')); p.wait_for_timeout(300)
        t(p.locator('#projection').is_hidden() and D.count() == 0, f'{N} : Échap revient au menu'); f = next(x for x in p.frames if '/missions/' in x.url); p.wait_for_timeout(300); t(f.evaluate("document.querySelector('#tab').hidden") and not f.evaluate("Object.entries({...localStorage, ...sessionStorage}).some(e => /mission|phrase/i.test(e.join(' ')))"), f'{N} : module rangé, rien d’enregistré chez lui')
        s = p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href])"); t(not any(n['phrase'][:25] in s for m in L for n in m['niveaux']) and m1['titre'] not in s, f'{N} : ni phrase ni titre dans le navigateur')
        if os.environ.get('TOUTES'): # toutes les missions, aux trois niveaux puis au niveau 3 seul
            pire = []
            for n in ('1-2-3', '3'):
                for k in range(0, len(L), 8):
                    G = L[k:k + 8]; p.evaluate("m => { location.hash = '#m=t:' + m }", ','.join(f"cm2.{m['id']}.{n}.1{'.01' if m['auChoix'] else ''}" for m in G)); p.wait_for_timeout(150); p.click('#projeter')
                    for j, m in enumerate(G):
                        p.wait_for_function("k => document.querySelector('#pno').textContent.startsWith(k + ' /') && document.querySelector('iframe.devant')", arg=j + 1, timeout=30000); f = mod(); f.wait_for_function("t => document.querySelector('#tab .ht')?.textContent.includes(t)", arg=m['titre'], timeout=10000); l = f.evaluate(LISIBLE); pire.append((l[1], m['id'], n)); t(l[0], f'{N} {m["id"]} niveaux {n} : dépasse {l}')
                        if j < len(G) - 1: p.click('#pap')
                    p.click('#pqu')
            print(f'· {N} : {len(pire)} écrans, plus petite phrase {min(pire)}')
        c.close()
    # ── Verrouillé, disparue, sans module
    c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); p.goto(DMC + '/#m=t:cm2.edl-00.2.1...edl~00,cm2.disparue.1.1,cm1.edl-00.1.1'); p.wait_for_function("JSON.parse(localStorage.getItem('dans-ma-classe:chap:edl') || '{}').pont === true", timeout=60000)
    p.click('#projeter'); p.click('#serrure [data-s]'); p.wait_for_selector('.scene .cle .clel input'); t('Missions' in p.locator('.carte').inner_text() and 'Étude de la langue 00' in p.locator('#pti').inner_text(), 'verrouillé : le mot de passe sur l’écran, le chapitre dans la barre'); p.fill('.scene .cle .clel input', MDP); p.click('.scene .cle .btn:not(.oeil)'); p.wait_for_selector('iframe.devant', timeout=60000); t(p.frame_locator('iframe.devant').locator('.ph').count() == 1 and 'Étude' not in p.locator('#pti').inner_text(), 'puis la mission, et son titre'); p.click('#pap'); p.wait_for_selector('.carte'); t('n’existe plus' in p.locator('.carte').inner_text() and p.locator('iframe.devant').count() == 0, 'mission disparue : signalée'); p.click('#pap'); p.wait_for_function("document.querySelector('#pno').textContent === '3 / 3'"); p.wait_for_selector('.carte'); t('n’existe plus' in p.locator('.carte').inner_text(), 'niveau sans missions : signalé'); p.keyboard.press('ArrowLeft'); p.keyboard.press('ArrowLeft'); p.wait_for_selector('iframe.devant', timeout=20000); t(True, 'et la journée continue'); c.close()
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
