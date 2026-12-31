#!/usr/bin/env python3
"""Un PDF par niveau, et une classe à cheval sur deux sites (CE2 du cycle 2, CM1 et CM2 du cycle 3) : ESSAI=… MDP=… python3 tests/niveaux_pdf.py [captures]"""
import sys, tempfile, pathlib, subprocess
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, MDP, sert, lancer, deux_sites
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
INIT = """window.print = () => { window.titres = [...(window.titres ?? []), document.title]; dispatchEvent(new Event('beforeprint')); }; addEventListener('message', (e) => { if (e.data?.source === 'dans-ma-classe' && e.data.type === 'deverrouiller') console.log('MDP ' + location.hostname); });"""
MENU = 'e:numeration@ce2.1.07,edl@ce2.01.08,numeration@cm1.1.08,edl@cm1.01.09,geometrie@cm1.1.10,numeration@cm1.2.13,numeration.1.10;l:geometrie@ce2.1,geometrie@cm1.2;n:ce2.RGljdMOpZSBiaWxhbg'
with sync_playwright() as pw:
    b = lancer(pw)
    def contexte(classe, panne=False, deux=True):
        c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert)
        if deux: deux_sites(c, panne)
        c.add_init_script(INIT + f"localStorage.getItem('dans-ma-classe:classe') || localStorage.setItem('dans-ma-classe:classe', '{classe}')"); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); p.envois = []; p.on('console', lambda m: p.envois.append(m.text[4:]) if m.text.startswith('MDP ') else None); return c, p
    pret = lambda p, l: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=l, timeout=60000)
    ouvrir = lambda p, m: (p.fill('#serrure .cle .clel input', m), p.click('#serrure .cle .btn:not(.oeil)'))
    fini = lambda p: (expect(p.locator('#toast')).to_contain_text('fenêtre d’impression', timeout=40000), p.wait_for_timeout(100))
    vide = lambda p: p.evaluate("document.querySelector('#toast').textContent = ''")
    def pdf(p, nom):
        p.pdf(path=CAP / nom, prefer_css_page_size=True); return [' '.join(x.split()) for x in subprocess.run(['pdftotext', '-layout', CAP / nom, '-'], capture_output=True, text=True).stdout.split('\f')[:-1]]
    exos = lambda p: p.locator('#papier .pex:not(.suite) h2 .pno').all_text_contents()
    # ── CE2 (site du cycle 2) et CM1 (site du cycle 3)
    c, p = contexte('["ce2","cm1"]'); p.goto(DMC + '/#m=' + MENU); pret(p, ['numeration@ce2', 'edl@ce2', 'numeration@cm1', 'edl@cm1', 'geometrie@cm1', 'geometrie@ce2', 'numeration'])
    t(p.locator('#maclasse button:not(:disabled)').evaluate_all('l => l.map(e => e.dataset.niv)') == ['ce2', 'cm1', 'cm2'], 'niveaux des deux sites'); t(p.locator('[data-demi=matin] .rythme [data-v="0"][aria-pressed=true]').count() == 5, 'à cheval sur deux cycles : chacun son rythme, sans rien régler')
    t(p.locator('#pdf').is_hidden() and p.locator('#pdfs [data-v]').evaluate_all('l => l.map(e => e.textContent)') == ['CE2', 'CM1', 'CM2'], 'un bouton PDF par niveau qui a des évaluations'); t(p.locator('#pdfs-a').is_hidden() and p.locator('#pdf-a').is_disabled(), 'après-midi sans évaluation : rien à imprimer'); t('Déverrouiller (2)' in p.locator('#ouvrir').inner_text(), 'deux sites, deux mots de passe annoncés'); p.screenshot(path=CAP / 'menu.png')
    p.click('#pdfs [data-v=ce2]'); t(p.locator('#serrure .clel input').count() == 1 and 'Cycle 2' in p.locator('#serrure label[for]').inner_text(), 'PDF du CE2 : seulement le mot de passe de son site'); ouvrir(p, 'mauvais-mot-de-passe'); expect(p.locator('#serrure .cmsg')).to_contain_text('incorrect', timeout=40000); ouvrir(p, MDP); fini(p)
    t(set(p.envois) == {'cycle2.essai.invalid'}, f'ce mot de passe ne part que vers son site {set(p.envois)}'); t(exos(p) == ['07', '08'] and p.locator('#papier .pclasse').text_content() == 'CE2', f'feuilles du CE2 seulement {exos(p)}'); P = pdf(p, 'ce2.pdf'); t(all('CE2' in x for x in P), 'CE2 écrit sur la feuille'); t(p.evaluate('titres.at(-1)').startswith('Évaluations CE2 matin '), 'nom du fichier')
    vide(p); p.envois.clear(); p.click('#pdfs [data-v=cm1]'); t('Cycle 3' in p.locator('#serrure label[for]').inner_text(), 'PDF du CM1 : le mot de passe de l’autre site est demandé, pas réutilisé'); ouvrir(p, MDP); fini(p); t(all('cycle2' not in x for x in p.envois) and p.envois, f'et ne part que vers lui {set(p.envois)}')
    t(sorted(exos(p)) == ['08', '09', '10', '13'] and p.locator('#papier .pclasse').text_content() == 'CM1', f'feuilles du CM1 {exos(p)}')
    # Avec le Seyès : lignes selon le niveau, plusieurs feuilles, le niveau sur chacune
    vide(p); p.check('#lignes'); p.click('#pdfs [data-v=cm1]'); p.wait_for_selector('.nblignes', timeout=30000); t('CM1' in p.locator('#serrt').inner_text() and p.locator('.nblignes li').count() == 4, 'lignes du CM1 seulement'); [p.click('.nblignes [data-k="0"][data-d="1"]') for _ in range(12)]; [p.click('.nblignes [data-k="1"][data-d="1"]') for _ in range(12)]; t(p.locator('#pdfs [data-v=ce2]').is_disabled(), 'un PDF à la fois'); p.click('#serrure [data-o]'); fini(p); P = pdf(p, 'cm1.pdf'); t(len(P) >= 2 and all('CM1' in x for x in P), f'CM1 écrit sur les {len(P)} feuilles'); t(p.locator('#pdfs [data-v=ce2]').is_enabled(), 'boutons rendus')
    p.click('#pdfs [data-v=ce2]'); p.wait_for_selector('.nblignes'); p.click('#serrure [data-f]'); p.wait_for_timeout(200); t(p.locator('#pdfs [data-v=ce2]').is_enabled(), 'annulé : on peut recommencer'); p.uncheck('#lignes')
    t(MDP not in p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href])"), 'mot de passe écrit nulle part')
    # Projection : les deux sites côte à côte
    p.click('#projeter'); p.wait_for_selector('.piste[data-p=cm1] .cahier'); p.wait_for_timeout(300); t(p.locator('.piste:not(.cachee)').count() == 2 and 'Dictée bilan' in p.locator('.piste[data-p=ce2] .cahier').text_content(), 'cahiers côte à côte'); p.click('.seg[data-p=ce2] .sap'); p.click('.seg[data-p=cm1] .sap'); p.wait_for_function("document.querySelectorAll('.piste:not(.cachee) .s-apprendre iframe').length === 2 && !document.querySelector('.piste:not(.cachee) .charge')", timeout=30000); p.wait_for_timeout(400)
    s = p.locator('.piste:not(.cachee) .s-apprendre iframe').evaluate_all('l => l.map(e => new URL(e.src).hostname)'); t(s[0] == 'cycle2.essai.invalid' and s[1] != s[0], f'une leçon de chaque site {s}'); p.screenshot(path=CAP / 'projection.png'); p.click('#pqu')
    p.click('#fermer'); t(p.locator('#papier').inner_html() == '' and 'Déverrouiller (2)' in p.locator('#ouvrir').inner_text(), 'tout verrouiller : les deux sites'); c.close()
    # ── Le site du cycle 2 ne répond pas
    c, p = contexte('["cm1","cm2"]', panne=True); p.goto(DMC + '/#m=' + MENU); pret(p, ['numeration@cm1', 'numeration', 'edl@cm1', 'geometrie@cm1']); t(p.locator('#maclasse [data-niv=ce2]').is_disabled(), 'site du cycle 2 en panne : son niveau est grisé'); p.click('#pdfs [data-v=cm2]'); ouvrir(p, MDP); fini(p); t(exos(p) == ['10'], 'l’autre site marche toujours'); m = p.evaluate("JSON.parse(localStorage.getItem('dans-ma-classe:menu')).matin"); t(sum(i['a'].endswith('@ce2') for i in m['e']) == 2, 'le menu du CE2 est gardé'); c.close()
    # ── Un seul niveau : comme avant
    c, p = contexte('["cm2"]', deux=False); p.goto(DMC + '/#m=e:numeration.1.10,histoire.01.13'); pret(p, ['numeration', 'histoire']); t(p.locator('#pdf').is_visible() and p.locator('#pdfs').is_hidden(), 'un seul niveau : un seul bouton'); p.click('#pdf'); ouvrir(p, MDP); fini(p); t(p.locator('#papier .pclasse, #papier [data-niv]').count() == 0 and p.evaluate('titres.at(-1)').startswith('Évaluations matin '), 'et la même feuille qu’avant'); c.close(); t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
