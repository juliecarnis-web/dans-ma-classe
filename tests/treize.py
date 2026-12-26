#!/usr/bin/env python3
"""Les 13 applis, chacune avec son mot de passe : HISTOIRE=… APPLIS=… python3 tests/treize.py [captures]
Pour chaque appli : exercices reçus, PDF sans correction ni exercice coupé, modelage et projection sans défilement, leçon et « En classe » sur la bonne notion."""
import os, re, sys, subprocess, tempfile, pathlib
from playwright.sync_api import sync_playwright
from serveur import DMC, SITES, HOTES, sert
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); SEUL = os.environ.get('SEUL', '').split(',') if os.environ.get('SEUL') else list(HOTES)
W, H = (int(x) for x in os.environ.get('TAILLE', '1920x1080').split('x'))
MDP = lambda a: 'apercu-histoire-cm2' if a == 'histoire' else f'motdepasse-{a}'
ok, rates, erreurs = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
TIENT = """() => { const m = document.querySelector('.mex'), h = m.querySelector('.fiche'), b = m.getBoundingClientRect(), n = m.querySelector('.mnav')?.getBoundingClientRect(); if (!h) return m.scrollHeight <= m.clientHeight + 2;
  const r = h.getBoundingClientRect(), z = h.shadowRoot.firstElementChild; return r.bottom <= (n ? n.top : b.bottom) + 2 && z.scrollWidth <= z.clientWidth + 2; }"""
FONTS = """() => { const out = []; const w = document.createTreeWalker(document.querySelector('#app') || document.body, 4); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !e.offsetParent || e.closest('footer, .fctrl, .ftop, svg, .sr-only, kbd, .katex')) continue; let z = 1; for (let p = e; p; p = p.parentElement) z *= parseFloat(getComputedStyle(p).zoom) || 1; out.push(Math.round(parseFloat(getComputedStyle(e).fontSize) * z)); } return out.sort((a, b) => a - b); }"""
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for a in SEUL:
        c = b.new_context(viewport={'width': W, 'height': H}, locale='fr-FR'); c.route('**/*', sert); c.add_init_script("window.print = () => dispatchEvent(new Event('beforeprint'))")
        p = c.new_page(); E = []
        p.on('pageerror', lambda e: E.append(f'pageerror {e}')); p.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and E.append(f'console {m.text[:200]}'))
        p.goto(DMC); p.wait_for_function("a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true", arg=a, timeout=40000)
        chs = p.evaluate("a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a)).chapitres", a)
        p.click('[data-sec=e] .ajout'); p.click(f'#choix [data-a="{a}"]'); p.click('#choix [data-c] >> nth=0')
        p.fill('#choix .cle input', MDP('histoire' if a != 'histoire' else 'edl')); p.click('#choix .cle .btn:not(.oeil)'); p.wait_for_function("document.querySelector('#choix .cmsg').textContent.includes('incorrect')", timeout=30000); t(True, f'{a} : le mot de passe d’une autre appli est refusé')
        p.fill('#choix .cle input', MDP(a)); p.click('#choix .cle .btn:not(.oeil)'); p.wait_for_function("!document.querySelector('#choix .cle')", timeout=30000)
        ex = p.evaluate("async () => { const { exercicesDe } = await import('/js/pont.js'); const { APPLIS } = await import('/js/catalogue.js'); return APPLIS.flatMap(a => exercicesDe(a.id).map(e => [e.n, e.chapitre])); }")
        t(len(ex) > 0 and all(x[1] in [k[0] for k in chs] for x in ex), f'{a} : exercices rangés dans les bons chapitres {ex[:3]}'); t(not any(x[0][0] in 'AB' for x in ex), f'{a} : pas de fiche réservée aux BEX'); p.click('#choix [data-f]')
        for f in p.frames:
            if HOTES[a] in f.url: s = f.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}])"); t('-prof"' not in s and MDP(a) not in s, f'{a} : rien de l’espace enseignant dans le navigateur')
        # PDF, par paquets de 7
        for k in range(0, len(ex), 7):
            L = ex[k:k + 7]; p.evaluate("m => { location.hash = '#m=' + m }", 'e:' + ','.join(f'{a}.{c}.{n}' for n, c in L)); p.wait_for_timeout(200); p.evaluate("document.querySelector('#toast').textContent = ''"); p.click('#pdf')
            p.wait_for_function("document.querySelector('#toast').textContent.includes('fenêtre') || document.querySelector('#serrure[open]') || document.querySelector('#toast').textContent.includes('pas pu')", timeout=90000)
            long = p.locator('#serrure [data-o]').count() and p.locator('#serrure[open]').count()
            if long: print('  long :', p.locator('#serrure p').first.inner_text()[:60]); p.click('#serrure [data-o]'); p.wait_for_function("document.querySelector('#toast').textContent.includes('fenêtre')")
            t('pas pu' not in p.locator('#toast').inner_text(), f'{a} : PDF préparé {L}')
            n = CAP / f'{a}{k // 7}.pdf'; p.pdf(path=n, prefer_css_page_size=True); pages = subprocess.run(['pdftotext', '-layout', n, '-'], capture_output=True, text=True).stdout.split('\f')[:-1]
            heads = p.evaluate("[...document.querySelectorAll('#papier .pex:not(.suite) h2 .pno')].map(e => e.textContent)"); t(sorted(h for j, h in enumerate(heads) if not j or h != heads[j - 1]) == sorted(n for n, c in L), f'{a} : tous les exercices, une fois {heads}')
            if not long: t(len(pages) <= len(L), f'{a} : aucun exercice coupé ({len(pages)} pages pour {len(L)})')
            t(p.evaluate("[...document.querySelectorAll('#papier .fiche')].every(h => !h.shadowRoot.querySelector('.xcorr, .pcorr, .xc, .crep, script') && h.shadowRoot.querySelector('.xex').textContent.trim().length > 5)"), f'{a} : fiche complète, sans correction')
        # Modelage et projection de chaque exercice (au plus 9)
        for n, ch in ex[::max(1, len(ex) // 9)]:
            if os.environ.get('V'): print('   ', n, flush=True)
            p.evaluate("m => { location.hash = '#m=' + m }", f'm:{a}.{ch}.{n};x:{a}.{ch}.p.{n}'); p.wait_for_timeout(150); p.click('#projeter'); p.wait_for_selector('.mex .fiche, .mvue', timeout=30000); p.wait_for_timeout(500)
            t(p.evaluate(TIENT), f'{a} {n} : modelage sans défilement'); p.screenshot(path=CAP / f'{a}-{n}-m.png')
            p.keyboard.press('ArrowRight'); p.wait_for_selector('iframe.devant, .quest .cons', timeout=30000); p.wait_for_timeout(700)
            if p.locator('iframe.devant').count():
                f = p.locator('iframe.devant').element_handle().content_frame(); t(f.evaluate("document.body.classList.contains('tni-play') && document.documentElement.scrollHeight <= innerHeight + 2"), f'{a} {n} : projection sans défilement')
                p.keyboard.press('c'); p.wait_for_timeout(500); fs = f.evaluate(FONTS); t(not fs or fs[0] >= 13, f'{a} {n} : texte lisible {fs[:4]}'); p.screenshot(path=CAP / f'{a}-{n}-p.png')
                p.keyboard.press('ArrowLeft'); p.wait_for_selector('.s-modelage'); t(p.locator('iframe.devant').count() == 0, f'{a} {n} : ← change d’écran depuis l’appli')
            else: p.keyboard.press('a'); p.keyboard.press('c'); p.wait_for_timeout(300); p.screenshot(path=CAP / f'{a}-{n}-p.png')
            p.click('#pqu')
        # Leçon et En classe sur toutes les notions
        for ch, titre in chs[::1 if len(chs) < 10 else 3]:
            p.evaluate("m => { location.hash = '#m=' + m }", f'l:{a}.{ch};x:{a}.{ch}.c'); p.wait_for_timeout(120); p.click('#projeter'); p.wait_for_function("!document.querySelector('.s-apprendre .charge') && document.querySelector('.s-apprendre iframe')", timeout=30000)
            f = p.locator('.s-apprendre iframe').element_handle().content_frame(); p.wait_for_timeout(250); x = f.evaluate("document.querySelector('#app').innerText"); net = lambda s: re.sub(r'\W+', '', s).lower(); t(net(titre)[:14] in net(x) or net(titre)[-14:] in net(x) or ch.lstrip('0') + '·' in x.replace(' ', ''), f'{a} {ch} : leçon ouverte sur la notion ({titre} / {x[:80]!r})')
            if ch == chs[0][0]: p.screenshot(path=CAP / f'{a}-lecon.png')
            p.click('#pap'); p.wait_for_function("!document.querySelector('.s-classe .charge') && document.querySelector('.s-classe iframe')", timeout=30000); p.wait_for_timeout(400); f = p.locator('.s-classe iframe').element_handle().content_frame()
            t(f.evaluate("document.body.classList.contains('tni-play')"), f'{a} {ch} : « En classe » lancé'); d = f.evaluate("[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]"); t(max(d) <= 2, f'{a} {ch} : « En classe » sans défilement {d}')
            p.screenshot(path=CAP / f'{a}-{ch}-c.png'); p.click('#pqu')
        t(not E, f'{a} : 0 erreur JS {E[:3]}'); erreurs += E; c.close(); print('·', a, len(ex), 'exercices', flush=True)
    b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s). Captures : {CAP}'); sys.exit(bool(rates))
