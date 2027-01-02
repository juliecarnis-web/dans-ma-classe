#!/usr/bin/env python3
"""Parcours complet dans un vrai navigateur, aux vraies adresses (voir serveur.py).
Avant : node tests/exercices-essai.mjs <essai/cycle3>, puis chiffrer le site d'essai.
ESSAI=essai/cycle3 MDP=mot de passe de test : python3 tests/e2e.py [captures]. TAILLES=1920x1080,1280x720 pour n'essayer que ces écrans."""
import os, re, sys, json, subprocess, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, SITE, MDP, sert, lancer
TAILLES = [tuple(int(x) for x in t.split('x')) for t in os.environ.get('TAILLES', '1920x1080,1366x768,1280x720,1024x768,820x1180').split(',')]
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True)
ok, rates, erreurs = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m)
def neuf(b, w=1920, h=1080, **k):
    c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', timezone_id='Europe/Paris', **k); c.route('**/*', sert)
    c.add_init_script("window.print = () => dispatchEvent(new Event('beforeprint'))")
    p = c.new_page(); p.on('pageerror', lambda e: erreurs.append(f'pageerror {e}'))
    p.on('console', lambda m: m.type == 'error' and erreurs.append(f'console {m.text}')); return c, p
def pret(p): p.wait_for_function("JSON.parse(localStorage.getItem('dans-ma-classe:chap:histoire')||'{}').pont === true", timeout=30000)
def ouvrir(p, portee='#serrure', mdp=MDP): p.fill(f'{portee} .cle .clel input', mdp); p.click(f'{portee} .cle .btn:not(.oeil)')
DEFILE = """() => { const z = document.querySelector('#projection'); const n = [document.scrollingElement, ...z.querySelectorAll('.scene, .scene *')]
  .filter(e => !e.closest('svg') && e.tagName !== 'CANVAS' && e.offsetParent !== null && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) && e.clientHeight && (e === document.scrollingElement || getComputedStyle(e).overflowY !== 'visible'));
  return n.map(e => e.tagName + '.' + e.className) }"""
QMIN = "() => Math.min(...[...document.querySelectorAll('.quest .q')].map(e => parseFloat(getComputedStyle(e).fontSize)))"
MIN = "() => Math.min(...[...document.querySelectorAll('.scene .q, .scene .cons, .scene .corr, .scene figcaption')].map(e => parseFloat(getComputedStyle(e).fontSize)))"
with sync_playwright() as pw:
    b = lancer(pw); c, p = neuf(b); c.grant_permissions(['clipboard-read', 'clipboard-write'], origin=DMC)
    p.goto(DMC); pret(p)
    # ── Composer
    p.click('[data-sec=e] .ajout'); expect(p.locator('#choix [data-a=histoire]')).to_be_enabled()
    t(p.locator('#choix [data-a]').count() == 13 and p.locator('#choix [data-a=dictees]').count() == 0, 'les 13 applis ouvertes ; les « Bientôt » sont cachées')
    t(p.locator('#choix h3').all_inner_texts() == ['Français', 'Mathématiques', 'Matières à faible horaire'], 'matières rangées comme dans le site unique')
    p.click('#choix [data-a=histoire]'); t(p.locator('#choix [data-c]').count() == 8, '8 chapitres reçus d’Histoire'); p.click('#choix [data-c="01"]')
    t(p.locator('#exos [data-n]').count() == 0, 'exercices invisibles sans mot de passe')
    ouvrir(p, '#choix', 'mauvais-mot-de-passe'); expect(p.locator('#choix .cmsg')).to_contain_text('incorrect', timeout=20000); t(True, 'mauvais mot de passe : message')
    ouvrir(p, '#choix'); p.locator('#exos [data-n="13"]').wait_for(timeout=20000); t(p.locator('#exos [data-n]').count() == 2, 'bon mot de passe : exercices du chapitre')
    p.click('#exos [data-n="13"]'); p.click('#choix [data-r="1"]'); p.click('#choix [data-c="00"]'); p.click('#exos [data-n="00"]'); p.click('#exos [data-n="01"]'); p.click('#choix [data-f]')
    p.click('[data-sec=e] [data-m="-1"][data-k="1"]'); t(p.locator('[data-sec=e] .no').all_inner_texts() == ['00', '13', '01'], 'ordre des évaluations modifiable')
    p.click('[data-sec=m] .ajout'); p.click('#choix [data-a=histoire]'); p.click('#choix [data-c="01"]'); p.click('#exos [data-n="14"]')
    p.click('[data-sec=l] .ajout'); p.click('#choix [data-a=histoire]'); p.click('#choix [data-c="03"]'); p.click('#choix [data-f]')
    p.click('[data-sec=x] .ajout'); p.click('#choix [data-a=histoire]'); p.click('#choix [data-c="02"]'); p.click('#choix [data-t=c]'); p.wait_for_selector('#reglage [data-o]:not([disabled])', timeout=30000); p.click('#reglage [data-o]'); p.wait_for_selector('#reglage', state='hidden'); p.click('#exos [data-n="25"]'); p.click('#choix [data-r="1"]'); p.click('#choix [data-c="00"]'); p.click('#exos [data-n="02"]'); p.click('#choix [data-f]')
    p.screenshot(path=CAP / 'menu.png', full_page=True)
    # ── Rien de secret dans le navigateur
    sto = p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href, document.cookie])")
    t(MDP not in sto and 'Bastille' not in sto and 'exercice de test' not in sto, 'ni mot de passe ni exercice dans le navigateur')
    for f in p.frames:
        if 'histoire' in f.url: s = f.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href])"); t(MDP not in s and 'prof"' not in s and 'histoire-prof' not in s, 'rien non plus du côté de l’appli'); break
    p.click('#lien'); expect(p.locator('#toast')).to_contain_text('Lien copié'); lien = p.evaluate('navigator.clipboard.readText()')
    t(re.fullmatch(re.escape(DMC) + r'/#m=[A-Za-z0-9_.,:;-]+', lien) is not None and MDP not in lien, 'le lien ne contient que des identifiants')
    # ── PDF
    p.click('#pdf'); p.wait_for_selector('#papier .pex', state='attached'); expect(p.locator('#toast')).to_contain_text('fenêtre d’impression', timeout=20000)
    t(p.locator('#papier .corr').count() == 0, 'aucune correction dans la fiche')
    def pdf(nom):
        p.pdf(path=CAP / nom, prefer_css_page_size=True)
        info = subprocess.run(['pdfinfo', CAP / nom], capture_output=True, text=True).stdout; t('A4' in info, f'{nom} : A4')
        return [' '.join(x.split()) for x in subprocess.run(['pdftotext', '-layout', CAP / nom, '-'], capture_output=True, text=True).stdout.split('\f')[:-1]]
    pages = pdf('evaluations.pdf'); tout = ' '.join(pages)
    t('Prénom' in pages[0] and 'Date' in pages[0] and len([x for x in pages if 'Prénom' in x]) == 1, 'ligne Prénom / Date')
    t(re.findall(r'(\d\d) Histoire : ', tout) == ['00', '13', '01'] and 'Évaluation' not in tout, 'exercices dans l’ordre choisi')
    t(all(x not in tout for x in ['La prise de la Bastille.', 'En 1792.', 'Le document 2.', '14 juillet 1789.']), 'PDF sans correction')
    for a, z in [('Quelle scène', 'Imagine les bruits'), ('En quelle année', 'Combien d’années'), ('Quel document est un texte', 'Regarde d’abord')]: t(any(a in x and z in x for x in pages), f'exercice entier sur une page : {a}')
    t(p.evaluate("Math.min(...[...document.querySelectorAll('#papier .q, #papier .pcons')].map(e => parseFloat(getComputedStyle(e).fontSize)))") >= 18.6, 'texte du PDF : 14 pt au moins')
    t(all('vercel' not in x and not re.search(r'\d sur \d', x) for x in pages), 'ni adresse, ni numéro de page du navigateur')
    p.evaluate("document.querySelector('#toast').textContent = ''"); p.check('#lignes'); p.click('#pdf'); p.wait_for_selector('.nblignes', timeout=20000); N0 = p.locator('.nblignes output').all_inner_texts(); p.screenshot(path=CAP / 'lignes.png')
    p.click('.nblignes [data-k="1"][data-d="1"]'); p.click('.nblignes [data-k="1"][data-d="1"]'); [p.click('.nblignes [data-k="2"][data-d="-1"]') for _ in range(30)]; N1 = p.locator('.nblignes output').all_inner_texts(); t(N1[0] == N0[0] and int(N1[1].split()[0]) == int(N0[1].split()[0]) + 2 and N1[2] == 'aucune', f'lignes ajustées {N0} → {N1}'); p.click('#serrure [data-o]'); expect(p.locator('#toast')).to_contain_text('fenêtre d’impression', timeout=20000); sp = pdf('seyes.pdf')
    S = p.evaluate("(() => { const z = document.querySelector('#papier'); z.hidden = false; const mm = 96 / 25.4, r = [...document.querySelectorAll('.ppage')].map(s => [s.getBoundingClientRect().height / mm, s.querySelectorAll('.pex').length, s.querySelectorAll('.pseyes').length, ...[...s.querySelectorAll('.pseyes')].map(e => e.getBoundingClientRect().height / mm / 8)]); z.hidden = true; return r; })()")
    t(len(sp) == len(S) and all(x[0] <= 284 and all(abs(y - round(y)) < .01 for y in x[3:]) for x in S) and [round(y) for x in S for y in x[3:]] == [int(n.split()[0]) for n in N1 if n != 'aucune'], f'Seyès : un espace par exercice, carreaux de 8 mm, une feuille par page {S}'); p.click('#pdf'); p.wait_for_selector('.nblignes'); t(p.locator('.nblignes output').all_inner_texts() == N1, 'réglage des lignes retenu'); p.click('#serrure [data-r]'); t(p.locator('.nblignes output').all_inner_texts() == N0, 'retour aux propositions'); p.click('#serrure [data-f]'); p.wait_for_timeout(200); t(p.locator('#pdf').is_enabled(), 'annuler')
    p.uncheck('#lignes')
    p.pdf(path=CAP / 'safari.pdf', width='744px', height='1085px'); t(len(subprocess.run(['pdftotext', CAP / 'safari.pdf', '-'], capture_output=True, text=True).stdout.split('\f')) - 1 == len(S), 'page réduite (imprimante) : ni feuille blanche, ni en-tête seul')
    # ── Projection au TNI, trois tailles d'écran
    for w, h in TAILLES:
        p.wait_for_function('!document.fullscreenElement'); p.wait_for_timeout(300); p.set_viewport_size({'width': w, 'height': h}); N = f'{w}×{h}'
        p.click('#projeter'); p.wait_for_selector('.cahier'); p.wait_for_timeout(300)
        t(p.evaluate(DEFILE) == [], f'{N} cahier sans défilement'); txt = p.locator('.cahier').text_content()
        lg = p.evaluate("""() => { const g = [...document.querySelectorAll('.cahier text')].map(e => ({t: e.textContent, c: e.getAttribute('fill'), y: +e.getAttribute('y'), no: e.classList.contains('no'), x: e.getBBox().x + e.getBBox().width}));
          const s = [...document.querySelectorAll('.cahier .souligne')].map(e => [+e.getAttribute('y1'), e.getAttribute('stroke')]); const vb = document.querySelector('.cahier').viewBox.baseVal; return {g, s, w: vb.width, h: vb.height}; }""")
        g = lg['g']; t(re.match(r'(Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche) ', g[0]['t']) is not None and g[0]['c'] == '#1d3fa6', f'{N} date du jour')
        t(all(x['c'] == '#c62828' for x in g[1:]) and len(lg['s']) == len(g) and all(s[1] == '#c62828' for s in lg['s']), f'{N} évaluations en rouge, tout souligné en rouge')
        t([x['t'] for x in g if x['no']] == ['N°00', 'N°13', 'N°01'] and 'Évaluation' not in txt and 'Histoire : ' in txt and all(0 < x['x'] < 16 for x in g if x['no']), f'{N} numéros dans la marge')
        t(all(x['y'] % 8 == 0 for x in g) and max(x['x'] for x in g) < lg['w'] and max(x['y'] for x in g) < lg['h'], f'{N} écriture sur les lignes, rien ne dépasse')
        noy = {x['y'] for x in g if x['no']}; ty = {x['y'] for x in g if not x['no']}; t(all(y - 8 in ty and y not in ty for y in noy) and min(noy) >= g[0]['y'] + 24, f'{N} le numéro est seul sur la ligne sous son titre')
        t(all(x not in txt for x in ['exercice de test', 'Quelle scène', 'Bastille']), f'{N} le cahier ne montre pas les énoncés')
        p.screenshot(path=CAP / f'cahier{w}.png')
        # Modelage
        p.keyboard.press('ArrowRight'); p.wait_for_selector('.mvue .q'); p.wait_for_timeout(400); t(p.evaluate(DEFILE) == [], f'{N} modelage sans défilement {p.evaluate(DEFILE)}'); t(p.evaluate(MIN) >= 16, f'{N} modelage : texte lisible'); p.screenshot(path=CAP / f'modelage{w}.png')
        t(p.locator('.scene .corr').count() == 0, f'{N} modelage sans correction')
        if w == 1920:
            encre = "() => { const c = document.querySelector('.feuillet canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, r = 0; for (let i = 0; i < d.length; i += 4) if (d[i+3] > 100) { n++; if (d[i] > 150) r++; } return [n, r]; }"
            bb = p.locator('.feuillet canvas').bounding_box()
            def trait(y, y2=None):
                p.mouse.move(bb['x'] + 150, bb['y'] + y); p.mouse.down(); p.mouse.move(bb['x'] + 400, bb['y'] + (y2 or y), steps=12); p.mouse.up(); p.wait_for_timeout(60)
            trait(150); n1 = p.evaluate(encre); t(n1[0] > 500 and n1[1] == 0, 'stylo bleu'); p.click('#projection [data-c=rouge]'); trait(250); n2 = p.evaluate(encre); t(n2[1] > 500, 'stylo rouge')
            p.click('[data-w="épais"]'); trait(350); n3 = p.evaluate(encre); t(n3[0] - n2[0] > 1.5 * (n2[0] - n1[0]), 'épaisseur')
            p.click('[data-o=gomme]'); trait(150); t(p.evaluate(encre)[0] < n3[0] - 300, 'gomme'); p.click('[data-o=annuler]'); t(p.evaluate(encre) == n3, 'annuler')
            p.click('[data-o=effacer]'); t(p.evaluate(encre)[0] == 0, 'tout effacer'); p.click('[data-o=annuler]'); t(p.evaluate(encre) == n3, 'annuler « tout effacer »')
            p.screenshot(path=CAP / 'modelage.png'); p.keyboard.press('ArrowLeft'); p.keyboard.press('ArrowRight'); p.wait_for_selector('.mvue .q'); p.wait_for_timeout(200); t(p.evaluate(encre)[0] == n3[0], 'les tracés restent quand on change d’écran')
            t(p.evaluate(MIN.replace(', .scene figcaption', '')) >= 1080 * .026, 'modelage : texte lisible de loin'); po = p.locator('.poignee').bounding_box(); p.mouse.move(po['x'] + 5, 500); p.mouse.down(); p.mouse.move(700, 500, steps=5); p.mouse.up(); p.wait_for_timeout(200); t(p.locator('.mex').bounding_box()['width'] < 720 and p.evaluate(DEFILE) == [], 'partage de l’écran réglable, toujours sans défilement')
        # Leçon : mode Apprendre complet (4 parties), ouvert sur le chapitre
        p.keyboard.press('ArrowRight'); fr = p.frame_locator('.s-apprendre iframe'); expect(fr.locator('h1')).to_contain_text('03', timeout=20000); t(fr.locator('.lstep').count() == 4, f'{N} leçon : les 4 parties'); p.wait_for_timeout(300); p.screenshot(path=CAP / f'lecon{w}.png')
        expect(p.locator('.charge')).to_have_count(0); t(not fr.locator('.site-header').is_visible(), f'{N} leçon sans l’en-tête de l’appli')
        fr.locator('.lstep').nth(1).click(); p.click('#pap'); fc = p.frame_locator('.s-classe iframe'); expect(fc.locator('.fnotion')).to_contain_text('révolution', timeout=20000); t(True, f'{N} « En classe » lancé sur la notion'); p.wait_for_timeout(300); t(p.evaluate("(() => { const f = document.querySelector('.s-classe iframe').getBoundingClientRect(), s = document.querySelector('.s-classe').getBoundingClientRect(); return Math.abs(f.width - s.width) < 2 && Math.abs(f.height - s.height) < 2; })()"), f'{N} appli agrandie, au bord près'); h > w or t(fc.locator('.fmain').evaluate('e => e.scrollHeight <= e.clientHeight + 2'), f'{N} « En classe » sans défilement')
        p.screenshot(path=CAP / f'classe{w}.png')
        p.click('#pav'); expect(fr.locator('.lstep').nth(1)).to_have_attribute('aria-current', 'step'); t(True, 'la leçon garde sa place'); p.click('#pap'); p.click('#pap')
        # Espace enseignant : questions une par une, correction
        p.wait_for_selector('.quest .cons'); t(p.locator('.quest .q').count() == 0, f'{N} questions cachées au départ'); p.keyboard.press('Space'); t(p.locator('.quest .q').count() == 1, f'{N} une question à la fois')
        p.keyboard.press('a'); p.keyboard.press('c'); t(p.locator('.quest .corr').count() == p.locator('.quest .q').count() == 2, f'{N} correction'); p.wait_for_timeout(200); t(p.evaluate(DEFILE) == [], f'{N} exercice sans défilement')
        p.screenshot(path=CAP / f'exercice{w}.png')
        p.keyboard.press('z'); t(p.locator('.loupe').is_visible(), 'document en grand'); p.keyboard.press('z'); t(p.locator('.loupe').count() == 0, 'loupe fermée')
        p.keyboard.press('ArrowRight'); p.wait_for_selector('.quest .cons'); p.keyboard.press('a'); p.keyboard.press('c'); p.wait_for_timeout(300); t(p.locator('.parties').is_visible(), f'{N} exercice long partagé en parties'); p.keyboard.press('ArrowUp'); t(p.locator('[data-t=ArrowDown]').is_enabled(), f'{N} partie précédente accessible'); t(p.evaluate(DEFILE) == [] and p.evaluate(QMIN) >= max(16, min(h * .031, w * .024)) - .1, f'{N} exercice très long : ni défilement, ni petit texte {p.evaluate(DEFILE)}')
        p.screenshot(path=CAP / f'long{w}.png'); p.keyboard.press('s'); t(p.locator('.somm button').count() == 6, 'sommaire'); p.locator('.somm button').nth(1).click(); t(p.locator('#pno').inner_text() == '2 / 6', 'saut par le sommaire')
        p.wait_for_selector('.mvue .q'); p.evaluate('document.exitFullscreen().catch(() => {})') if p.evaluate('!!document.fullscreenElement') else p.keyboard.press('Escape'); p.wait_for_timeout(300)
        if p.locator('#projection').is_visible(): p.keyboard.press('Escape')
        t(p.locator('#projection').is_hidden() and p.locator('#projeter').is_visible(), f'{N} Échap ramène au menu')
    # ── Exercice trop long : prévenu, coupé seulement entre deux questions ; 7 évaluations et modelage très long
    p.evaluate("location.hash = '#m=e:histoire.00.02,histoire.01.13,histoire.03.x1,histoire.04.x2,histoire.05.x3,histoire.06.x4,histoire.07.x5;m:histoire.00.02'"); p.wait_for_timeout(300)
    t(p.locator('[data-sec=e] .perdu').count() == 5, 'exercice disparu : signalé dans le menu')
    p.click('#projeter'); p.wait_for_selector('.cahier'); p.wait_for_timeout(300); r = p.evaluate("[...document.querySelectorAll('.cahier text')].map(e => +e.getAttribute('y'))"); t(p.locator('.cahier .no').count() == 7 and max(r) < p.evaluate("document.querySelector('.cahier').viewBox.baseVal.height"), '7 évaluations tiennent sur le cahier'); p.screenshot(path=CAP / 'cahier7.png'); p.click('#pqu')
    p.evaluate("location.hash = '#m=e:' + Array.from({ length: 16 }, (_, k) => 'histoire.0' + k % 8 + '.y' + k).join() + ';x:' + Array.from({ length: 14 }, (_, k) => 'histoire.0' + k % 8 + '.c').join()"); p.wait_for_timeout(300); t(p.locator('[data-sec=e] li').count() == 16 and p.locator('[data-sec=x] li').count() == 14 and p.locator('[data-sec=e] .ajout').first.is_visible() and p.locator('[data-sec=x] .ajout').first.is_visible(), '16 évaluations, 14 entraînements, et toujours la place d’en ajouter'); p.screenshot(path=CAP / 'nombreux.png', full_page=True)
    p.click('#projeter'); p.wait_for_selector('.cahier'); p.wait_for_timeout(300); NC = [p.locator('.cahier .no').count()]; p.screenshot(path=CAP / 'cahier16a.png')
    for _ in range(2): p.keyboard.press('ArrowRight'); p.wait_for_timeout(400); NC.append(p.locator('.cahier .no').count()); t(p.evaluate(DEFILE) == [], 'suite du cahier sans défilement')
    p.screenshot(path=CAP / 'cahier16c.png'); t(NC == [7, 7, 2] and '3 / 3' in p.locator('#pti').inner_text() and p.locator('#pno').inner_text() == '3 / 17', f'cahier sur plusieurs écrans {NC}'); p.keyboard.press('s'); p.wait_for_timeout(200); p.screenshot(path=CAP / 'somm17.png'); p.click('#somf'); p.click('#pqu')
    p.evaluate("location.hash = '#m=e:histoire.00.02;m:histoire.00.02'"); p.wait_for_timeout(300); p.click('#projeter'); p.wait_for_selector('.cahier')
    p.keyboard.press('ArrowRight'); p.wait_for_selector('.mnav'); vus = 0
    while True:
        t(p.evaluate(DEFILE) == [] and p.evaluate("(() => { const n = document.querySelector('.mnav').getBoundingClientRect(), q = [...document.querySelectorAll('.mvue .q')].map(e => e.getBoundingClientRect().bottom); return !q.length || Math.max(...q) <= n.top + 1; })()"), 'modelage long : partie entière à l’écran'); vus += p.locator('.mvue .q').count()
        if p.locator('[data-p="1"]').is_disabled(): break
        p.click('[data-p="1"]')
    t(vus == 14, f'modelage long : les 14 questions sont accessibles ({vus})'); p.click('#pqu')
    p.evaluate("location.hash = '#m=e:histoire.01.13,histoire.00.02'"); p.wait_for_timeout(300); p.click('#pdf'); p.locator('#serrure [data-o]').wait_for(timeout=20000); t('Histoire n° 02' in p.locator('#serrure').inner_text(), 'exercice de plus d’une page : prévenue'); p.click('#serrure [data-o]'); p.wait_for_timeout(300)
    pages = pdf('long.pdf'); t(all(any(f'Question {k} ' in x for x in pages) for k in range(1, 15)), 'exercice long : rien ne manque')
    # ── Tout verrouiller, puis le lien dans un navigateur neuf (à l'école)
    p.click('#fermer'); t(p.locator('#papier').inner_html() == '' and p.locator('#cadres iframe').count() == 0, 'verrouiller efface les contenus'); c.close()
    # ── Trousseau : un seul mot de passe
    c, p = neuf(b, 1366, 768); p.goto(DMC + '/#m=e:histoire.00.01;x:histoire.00.p.00'); pret(p); TR = 'quatre mots sans rapport'; LS = "JSON.stringify({...localStorage})"
    p.click('#trousseau'); C = p.locator('#serrure input[type=password]'); C.nth(0).fill('court'); C.nth(1).fill('court'); p.click('#serrure .btn:has-text("Créer")'); expect(p.locator('#serrure .cmsg')).to_contain_text('Trop court')
    C.nth(0).fill(TR); C.nth(1).fill(TR + 'x'); p.click('#serrure .btn:has-text("Créer")'); expect(p.locator('#serrure .cmsg')).to_contain_text('différents')
    C.nth(1).fill(TR); p.click('#serrure .btn:has-text("Créer")'); H = '#serrure [data-a=site-cycle3]'; p.wait_for_selector(H); p.fill(f'{H} input', 'faux'); p.click(f'{H} .btn:not(.oeil)'); expect(p.locator(f'{H} .cmsg')).to_contain_text('incorrect', timeout=20000)
    p.fill(f'{H} input', MDP); p.click(f'{H} .btn:not(.oeil)'); expect(p.locator(H)).to_contain_text('✓', timeout=20000); s = p.evaluate(LS); t('trousseau' in s and MDP not in s and TR not in s, 'trousseau enregistré, illisible')
    with p.expect_download() as dl: p.click('#serrure [data-c]')
    dl.value.save_as(CAP / 'copie.json'); s = (CAP / 'copie.json').read_text(); t('bloc' in s and MDP not in s and TR not in s, 'copie chiffrée'); p.screenshot(path=CAP / 'trousseau.png')
    p.reload(); pret(p); p.click('#projeter'); t(p.locator('#serrure .clel input').count() == 1, 'un seul mot de passe demandé'); ouvrir(p, mdp=MDP); expect(p.locator('#serrure .cmsg')).to_contain_text('Ce n’est pas', timeout=20000); p.screenshot(path=CAP / 'trousseau2.png')
    ouvrir(p, mdp=TR); p.wait_for_selector('.cahier, .quest .cons', timeout=30000); p.click('#pap'); p.wait_for_selector('.quest .cons', timeout=20000); t(True, 'trousseau ouvert : la projection démarre, sans autre mot de passe'); p.click('#pqu')
    p.click('#fermer'); p.click('[data-sec=e] .ajout'); p.click('#choix [data-a=histoire]'); p.click('#choix [data-c="01"]'); ouvrir(p, '#choix', TR); p.wait_for_selector('#exos [data-n]', timeout=30000); t(True, 'verrouillé puis rouvert depuis le choix d’un exercice'); p.click('#choix [data-f]')
    p.click('#fermer'); p.evaluate("dispatchEvent(new Event('x'))"); p.click('#trousseau'); p.click('#serrure [data-o]'); p.click('#serrure [data-s]'); t('trousseau' not in p.evaluate("Object.entries(localStorage).filter(x => x[1] !== 'null').map(x => x[0]).join()"), 'trousseau oublié : supprimé'); p.set_input_files('#serrure input[type=file]', CAP / 'copie.json'); p.wait_for_selector('#serrure [data-o]'); ouvrir(p, mdp=TR); p.wait_for_selector('#serrure', state='hidden', timeout=20000); t('(1)' in p.locator('#trousseau').inner_text(), 'copie reprise et ouverte'); c.close()
    # ── Lien préparé le dimanche, projeté le lundi : date du lundi
    import datetime as dt; c, p = neuf(b, 1366, 768); p.clock.set_fixed_time(dt.datetime(2027, 1, 4, 8, 30)); p.goto(DMC + '/#m=e:histoire.00.01'); pret(p); p.click('#projeter'); p.click('#serrure [data-s]') if p.locator('#serrure[open]').count() else None; p.wait_for_selector('.cahier'); t(p.locator('.cahier text').first.text_content().startswith('Lundi 4 janvier 2027'), 'le cahier porte la date du jour de la projection'); c.close()
    # ── Matin et après-midi
    c, p = neuf(b, 1366, 768); p.goto(DMC + '/#a=e:histoire.00.01;l:histoire.03'); pret(p); M, A = '[data-demi=matin]', '[data-demi=aprem]'
    t(p.locator(f'{M} .items li').count() == 0 and p.locator(f'{A} .items li').count() == 2 and p.locator('#projeter').is_disabled() and p.locator('#projeter-a').is_enabled(), 'lien de l’après-midi seul')
    p.click('#lien'); t(p.input_value('#lienvu') == DMC + '/#a=e:histoire.00.01;l:histoire.03', 'le lien ne contient que l’après-midi')
    p.click(f'{M} [data-sec=l] .ajout'); p.click('#choix [data-a=histoire]'); p.click('#choix [data-c="02"]'); p.click('#choix [data-f]'); t(p.locator(f'{M} .items li').count() == 1 and p.locator(f'{A} .items li').count() == 2, 'ajout le matin : l’après-midi ne bouge pas')
    p.click('#lien'); deux = p.input_value('#lienvu'); t(deux == DMC + '/#m=l:histoire.02&a=e:histoire.00.01;l:histoire.03', f'le lien contient les deux {deux}')
    p.click('#pdf-a'); ouvrir(p); expect(p.locator('#toast')).to_contain_text('fenêtre d’impression', timeout=20000); t(p.locator('#papier .pex').count() == 1, 'PDF de l’après-midi')
    p.click('#projeter-a'); p.wait_for_selector('.cahier'); t(p.locator('.somm button').count() == 2, 'projection de l’après-midi'); p.click('#pqu')
    p.click('#projeter'); p.wait_for_selector('.s-apprendre'); t(p.locator('.somm button').count() == 1, 'projection du matin'); p.click('#pqu')
    p.click('#vider'); t(p.locator(f'{A} .items li').count() == 2 and p.locator(f'{M} .items li').count() == 0, 'vider le matin garde l’après-midi'); p.click('#toast button'); t(p.locator(f'{M} .items li').count() == 1, 'annuler'); p.screenshot(path=CAP / 'jour.png', full_page=True); c.close()
    c, p = neuf(b, 1366, 768); p.goto(lien); pret(p); t(p.locator('.items li').count() == 8 and p.locator('[data-sec=e] .no').all_inner_texts() == ['00', '13', '01'], 'le lien recharge le menu'); t('#' not in p.url, 'adresse nettoyée')
    p.click('#projeter'); ouvrir(p, mdp='faux-mot-de-passe'); expect(p.locator('#serrure .cmsg')).to_contain_text('incorrect', timeout=20000); p.click('#serrure [data-s]'); p.wait_for_selector('.cahier'); t(True, 'cahier projeté sans mot de passe')
    p.keyboard.press('ArrowRight'); p.wait_for_selector('.mex .cle'); ouvrir(p, '.mex'); p.wait_for_selector('.mvue .q', timeout=20000); t(True, 'mot de passe demandé sur l’écran, puis exercice affiché'); p.click('#pap'); p.click('#pap'); p.click('#pap'); p.wait_for_selector('.quest .cons'); t(True, 'une seule fois par séance'); p.click('#pqu')
    p.reload(); pret(p); t(p.locator('.items li').count() == 8, 'menu mémorisé'); t('Déverrouiller (1)' in p.locator('#ouvrir').inner_text(), 'mot de passe oublié après actualisation')
    # ── Une page inconnue ne peut rien obtenir de l'appli
    q = c.new_page(); c.route('https://pirate.example/**', lambda r: r.fulfill(content_type='text/html', body='<!DOCTYPE html><iframe src="' + SITE + '/cm2/histoire/?pont=1"></iframe>')); q.goto('https://pirate.example/'); q.wait_for_timeout(1500)
    rep = q.evaluate("""m => new Promise(ok => { const r = []; addEventListener('message', e => r.push(e.data)); const f = document.querySelector('iframe').contentWindow; f.postMessage({source: 'dans-ma-classe', v: 1, id: 1, type: 'bonjour'}, '*'); f.postMessage({source: 'dans-ma-classe', v: 1, id: 2, type: 'deverrouiller', mdp: m}, '*'); setTimeout(() => ok(r), 4000); })""", MDP); t(rep == [], 'origine inconnue : aucune réponse, même avec le bon mot de passe'); q.close()
    # ── L'appli ouverte normalement n'a pas changé
    q = c.new_page(); q.on('pageerror', lambda e: erreurs.append(str(e))); q.goto(SITE + '/cm2/histoire/'); t(q.locator('.site-header').is_visible() and q.locator('.modes .mode').count() == 4 and 'in-pont' not in (q.locator('html').get_attribute('class') or ''), 'Histoire ouverte seule : inchangée'); c.close()
    # ── Téléphone
    c, p = neuf(b, 390, 800, has_touch=True, is_mobile=True); p.goto(lien); pret(p); L = "document.documentElement.scrollWidth <= innerWidth"; t(p.evaluate(L), 'mobile : pas de débordement'); p.screenshot(path=CAP / 'mobile.png', full_page=True)
    p.click('[data-sec=x] .ajout'); t(p.evaluate(L) and p.evaluate("document.querySelector('#choix').scrollWidth <= document.querySelector('#choix').clientWidth"), 'mobile : choix'); p.click('#choix [data-f]'); p.click('#projeter'); ouvrir(p); p.wait_for_selector('.cahier', timeout=20000); t(p.evaluate(L), 'mobile : cahier')
    for k in range(5): p.click('#pap'); p.wait_for_timeout(500); t(p.evaluate(L), f'mobile : écran {k + 2}')
    b.close()
t(not erreurs, f'0 erreur JS : {erreurs[:5]}')
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s). Captures : {CAP}'); sys.exit(bool(rates))
