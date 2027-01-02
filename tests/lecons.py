#!/usr/bin/env python3
"""Plusieurs leçons dans la même demi-journée, à un ou deux niveaux : ESSAI=<faux site> python3 tests/lecons.py [captures]"""
import sys, tempfile, pathlib
from playwright.sync_api import sync_playwright
from serveur import DMC, sert, lancer
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
with sync_playwright() as pw:
    b = lancer(pw)
    def neuf(w=1366, h=768, **o): c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', **o); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); return c, p
    pret = lambda p, *l: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=list(l), timeout=60000)
    menu = lambda p, d='matin': p.evaluate("d => JSON.parse(localStorage.getItem('dans-ma-classe:menu'))[d]", d)
    L = lambda p, d='matin': [i['a'] + '.' + i['c'] + ('*' if i.get('g') else '') for i in menu(p, d)['l']]
    large = lambda p: p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    Z = lambda d='matin': f'[data-demi={d}] [data-sec=l]'; fin = lambda p: p.locator('#choix [data-f]').inner_text()
    def prendre(p, a, *chs):
        if p.locator('#choix [data-r="0"]').count(): p.click('#choix [data-r="0"]')
        p.click(f'#choix [data-a="{a}"]'); [p.click(f'#choix [data-c="{c}"]') for c in chs]
    # ── Un seul niveau
    c, p = neuf(); p.goto(DMC); pret(p, 'histoire', 'emc', 'geometrie')
    t('Ajouter des leçons' in p.locator(f'{Z()} .ajout').inner_text(), 'bouton'); p.click(f'{Z()} .ajout'); prendre(p, 'histoire', '01', '02'); t(p.locator('#choix').is_visible() and L(p) == ['histoire.01', 'histoire.02'] and fin(p) == 'Terminé (2)', 'deux leçons de la même appli, sans fermer la fenêtre'); p.screenshot(path=CAP / '1-choix.png')
    t(p.locator('#choix [data-c][aria-pressed=true]').count() == 2 and p.evaluate("document.activeElement.dataset.c") == '02', 'leçons cochées, clavier resté en place')
    prendre(p, 'emc', '01'); p.click('#choix [data-r="0"]'); prendre(p, 'histoire', '01'); t(L(p) == ['histoire.02', 'emc.01'], 'un deuxième clic retire'); p.click('#choix [data-c="01"]'); p.click('#choix [data-f]'); t(L(p) == ['histoire.02', 'emc.01', 'histoire.01'], 'trois leçons')
    p.click(f'{Z()} li:nth-child(3) [data-m="-1"]'); t(L(p) == ['histoire.02', 'histoire.01', 'emc.01'], 'monter'); p.click(f'{Z()} li:nth-child(1) [data-m="1"]'); t(L(p) == ['histoire.01', 'histoire.02', 'emc.01'], 'descendre'); t(p.locator(f'{Z()} li:first-child [data-m="-1"]').is_disabled() and p.locator(f'{Z()} li:last-child [data-m="1"]').is_disabled(), '↑ et ↓ s’arrêtent aux bords')
    p.click(f'{Z("aprem")} .ajout'); prendre(p, 'geometrie', '1', '2', '3'); p.click('#choix [data-f]'); t(L(p, 'aprem') == ['geometrie.1', 'geometrie.2', 'geometrie.3'] and len(L(p)) == 3, 'trois autres l’après-midi'); t('3 leçons' in p.locator('#resume').inner_text(), p.locator('#resume').inner_text()); p.screenshot(path=CAP / '2-menu.png', full_page=True)
    p.reload(); pret(p, 'histoire'); t(len(L(p)) == 3 and p.locator(f'{Z()} li').count() == 3, 'page rechargée : tout est là'); p.click('#lien'); lien = p.input_value('#lienvu'); avant = [menu(p), menu(p, 'aprem')]; t('l:histoire.01,histoire.02,emc.01' in lien, lien)
    c2, q = neuf(); q.goto(lien); pret(q, 'histoire'); t([menu(q), menu(q, 'aprem')] == avant, 'lien ouvert ailleurs : mêmes leçons, même ordre'); c2.close()
    # modelage : toujours un seul
    p.evaluate("location.hash = '#m=m:histoire.01.13,histoire.02.25'"); p.wait_for_timeout(200); t(len(menu(p)['m']) == 1, 'un seul modelage')
    # ── Projection : six leçons, chacune garde sa place
    p.goto(DMC + '/?r=1#m=l:histoire.01,histoire.02,emc.01,geometrie.1,geometrie.2,edl.01'); pret(p, 'edl'); p.click('#projeter'); cadre = lambda: p.locator('.s-apprendre:not([hidden]) iframe').element_handle().content_frame()
    def attend(): p.wait_for_function("(() => { const s = document.querySelector('.s-apprendre:not([hidden])'); return s && s.querySelector('iframe') && !s.querySelector('.charge'); })()", timeout=20000); p.wait_for_timeout(150)
    attend(); cadre().evaluate("window.__ici = 'première'"); noms = []
    for k in range(6):
        t(p.locator('#pno').inner_text() == f'{k + 1} / 6', f'écran {k + 1}'); noms.append(p.locator('#pti').inner_text()); cadre().evaluate("k => { window.__k = k; }", k)
        if k < 5: p.keyboard.press('ArrowRight') if k % 2 else p.click('#pap'); attend()
    t(len(set(noms)) == 6, f'un écran par leçon {noms}'); t(p.locator('.s-apprendre iframe').count() == 6 and p.locator('.s-apprendre:not([hidden])').count() == 1, 'une seule leçon visible')
    for k in range(4, -1, -1): p.click('#pav'); p.wait_for_timeout(120); t(cadre().evaluate('window.__k') == k, f'retour : leçon {k + 1} non rechargée')
    t(cadre().evaluate('window.__ici') == 'première', 'la première leçon, là où elle était'); p.click('#pqu'); p.wait_for_timeout(300); t(p.locator('.s-apprendre iframe').count() == 0, 'tout est fermé en quittant'); c.close()
    # ── Deux niveaux
    c, p = neuf(); p.goto(DMC); pret(p, 'histoire', 'emc'); p.click('#maclasse [data-niv=cm1]'); pret(p, 'histoire@cm1', 'geometrie@cm1'); col = lambda n, d='matin': f'{Z(d)} .colonne[data-n={n}]'
    t(p.locator(f'{Z()} .pourtous').inner_text() == '+ Ajouter une leçon pour toute la classe', 'bouton pour toute la classe'); p.click(f'{Z()} .pourtous'); t(p.locator('#choix .colonne').count() == 0 and 'toute la classe' in p.locator('#choixt').inner_text(), 'une leçon commune, pas un chapitre par niveau'); p.click('#choix .nivs [data-niv=cm2]'); prendre(p, 'emc', '01', '02'); prendre(p, 'histoire', '01'); t(fin(p) == 'Terminé (3)', fin(p)); p.click('#choix [data-f]'); t(L(p) == ['emc.01*', 'emc.02*', 'histoire.01*'], 'trois leçons pour toute la classe')
    p.click(col('cm2') + ' .ajoutn'); p.click('#choix [data-a="emc"]'); t(p.locator('#choix [data-c="01"]').get_attribute('aria-pressed') == 'false', 'pas cochée pour le CM2 seul'); p.click('#choix [data-c="01"]'); t(L(p) == ['emc.01*', 'emc.02*', 'histoire.01*', 'emc.01'] and fin(p) == 'Terminé (1)', 'la même leçon, commune et propre au CM2'); p.click('#choix [data-f]')
    p.click(f'{Z()} .pourtous'); p.click('#choix .nivs [data-niv=cm2]'); prendre(p, 'emc', '01'); t(L(p) == ['emc.02*', 'histoire.01*', 'emc.01'], 'retirer la commune ne touche pas celle du CM2'); p.click('#choix [data-c="01"]'); p.click('#choix [data-f]'); t(L(p)[-1] == 'emc.01*' and 'emc.01' in L(p), 'et la remettre non plus')
    p.click(col('cm1') + ' .ajoutn'); prendre(p, 'geometrie@cm1', '1', '2'); p.click('#choix [data-f]'); t(p.locator(col('cm1') + ' li').count() == 2 and p.locator(col('cm2') + ' li').count() == 1 and p.locator(f'{Z()} .communs li').count() == 3, 'chacun à sa place')
    p.click(f'{Z()} .communs li:nth-child(1) [data-m="1"]'); t([x for x in L(p) if '*' in x] == ['histoire.01*', 'emc.02*', 'emc.01*'] and [x for x in L(p) if 'cm1' in x] == ['geometrie@cm1.1', 'geometrie@cm1.2'], 'ranger les communes sans déranger les autres'); t(large(p), 'rien ne dépasse'); p.screenshot(path=CAP / '3-deux-niveaux.png', full_page=True)
    p.click('#lien'); lien = p.input_value('#lienvu'); av = menu(p); p.click(f'{Z()} .rythme [data-v="0"]'); t(L(p) == [i['a'] + '.' + i['c'] + ('*' if i.get('g') else '') for i in av['l']] and p.locator(f'{Z()} .pourtous').count() == 0 and p.locator(f'{Z()} .communs li').count() == 3, 'chacun son rythme : rien de perdu')
    p.click(col('cm2') + ' .ajoutn'); prendre(p, 'histoire', '02'); p.click('#choix [data-f]'); t(p.locator(col('cm2') + ' li').count() == 2, 'chacun son rythme : on ajoute aussi'); p.click(col('cm2') + ' li:nth-child(2) [data-x]'); t(p.locator(col('cm2') + ' li').count() == 1 and p.locator('#choix[open]').count() == 0, 'retirer avec ✕'); p.click(f'{Z()} .rythme [data-v="1"]')
    p.click('#projeter'); p.wait_for_selector('.s-apprendre iframe', state='attached'); p.wait_for_timeout(500); t(p.locator('.seg').count() == 3, 'tous, CM1, CM2'); p.screenshot(path=CAP / '4-projection.png'); p.click('#pqu'); p.wait_for_timeout(200)
    p.click('#maclasse [data-niv=cm1]'); t(len(L(p)) == 6, 'retour à un niveau : rien de perdu'); p.click(f'{Z()} .ajout'); prendre(p, 'histoire'); t(p.locator('#choix [data-c="01"]').get_attribute('aria-pressed') == 'true', 'un seul niveau : la leçon commune compte comme choisie'); c.close()
    # ── Écrans, ancien menu
    for w, h, o in ((1280, 720, {}), (1920, 1080, {}), (820, 1180, {'has_touch': True}), (390, 800, {'is_mobile': True, 'has_touch': True})):
        c, p = neuf(w, h, **o); p.goto(lien); pret(p, 'histoire'); t([i for i in menu(p)['l']] == av['l'] and large(p), f'{w} × {h} : menu'); p.screenshot(path=CAP / f'5-{w}.png', full_page=True); b1 = p.locator(f'{Z()} .pourtous, {Z()} .ajout').locator('visible=true').first; b1.click(); p.locator('#choix [data-a]:enabled').first.click(); g = p.locator('#choix').bounding_box(); t(g['x'] >= 0 and g['x'] + g['width'] <= w and large(p), f'{w} × {h} : fenêtre'); p.screenshot(path=CAP / f'6-{w}.png'); c.close()
    c, p = neuf(); p.add_init_script("if (!localStorage.getItem('dans-ma-classe:menu')) localStorage.setItem('dans-ma-classe:menu', JSON.stringify({ e: [], m: [], l: [{ a: 'histoire', c: '02' }], x: [] }))"); p.goto(DMC); pret(p, 'histoire'); t(p.locator(f'{Z()} li').count() == 1, 'ancien menu : sa leçon'); p.click(f'{Z()} .ajout'); prendre(p, 'emc', '01'); t(L(p) == ['histoire.02', 'emc.01'], 'une leçon s’ajoute à l’ancienne'); p.goto(DMC + '/?r=2#m=l:histoire.03'); p.wait_for_timeout(400); t(L(p) == ['histoire.03'], 'ancien lien : une seule leçon')
    t(not E, f'erreurs JS : {E}'); b.close()
print(f'✓ {ok} contrôles réussis, {len(rates)} échec(s). Captures : {CAP}'); sys.exit(bool(rates))
