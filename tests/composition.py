#!/usr/bin/env python3
"""Composer pour plusieurs niveaux (mêmes faux CM1 que niveaux.py) : ESSAI=… MDP=… python3 tests/composition.py [captures]"""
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
    def neuf(w=1366, h=900, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', **k); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); return c, p
    pret = lambda p, *l: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=list(l), timeout=60000)
    menu = lambda p, d='matin': json.loads(p.evaluate("localStorage.getItem('dans-ma-classe:menu')"))[d]
    col = lambda s, n, d='matin': f'[data-demi={d}] [data-sec={s}] .colonne[data-n={n}]'
    presse = lambda p, s: p.locator(f'[data-demi=matin] [data-sec={s}] .rythme [aria-pressed=true]').inner_text()
    large = lambda p: p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    c, p = neuf(); p.goto(DMC); pret(p, 'numeration', 'histoire'); t(p.locator('#maclasse button:disabled').count() == 3 and p.locator('.rythme:visible, .colonne:visible, .entetes:visible').count() == 0 and p.locator('.ajout:visible').count() == 10, 'un seul niveau : l’écran d’avant')
    p.click('#maclasse [data-niv=cm1]'); pret(p, 'numeration@cm1', 'histoire@cm1', 'edl@cm1', 'geometrie@cm1'); t(p.locator('[data-demi=matin] .entetes .niv').all_inner_texts() == ['CM1', 'CM2'] and p.locator('.ajout:visible').count() == 0 and p.locator('.colonne:visible').count() == 20, 'deux niveaux : une colonne chacun, dans les cinq parties, matin et après-midi')
    t(all(presse(p, s) == 'Ensemble' for s in 'emlx'), 'même cycle : « Ensemble » au départ')
    # ── Évaluations ensemble : le chapitre une fois, les exercices de chaque niveau
    p.click('[data-demi=matin] [data-sec=e] .pourtous'); t(p.locator('#choix [data-a]').count() == 13 and p.locator('#choix [data-a]:not([disabled])').count() == 4 and 'Seulement en CM2' in p.locator('#choix [data-a=emc]').inner_text(), 'matières communes aux deux niveaux'); p.screenshot(path=CAP / '1-matieres.png')
    p.click('#choix [data-a=numeration]'); p.click('#choix [data-c="1"]'); t(p.locator('#choix .cle .clel input').count() == 1 and 'même mot de passe' in p.locator('#choix').inner_text(), 'un seul mot de passe pour les deux colonnes')
    p.fill('#choix .cle .clel input', MDP); p.click('#choix .cle .btn:not(.oeil)'); p.wait_for_function("document.querySelectorAll('#choix .exos').length === 2", timeout=40000); t([p.locator(f'#choix [data-n={n}] select').input_value() for n in ('cm1', 'cm2')] == ['1', '1'], 'le même chapitre des deux côtés')
    p.click('#choix .colonne[data-n=cm1] .zexos [data-n] >> nth=0'); p.click('#choix .colonne[data-n=cm2] .zexos [data-n] >> nth=1'); p.click('#choix .colonne[data-n=cm2] .zexos [data-n] >> nth=2'); p.screenshot(path=CAP / '2-exercices.png')
    M = menu(p)['e']; t([i['a'] for i in M] == ['numeration@cm1', 'numeration', 'numeration'] and all(i['c'] == '1' for i in M) and len({i['n'] for i in M}) == 3, f'chaque niveau a ses exercices {M}')
    p.select_option('#choix .colonne[data-n=cm1] select', '2'); t(p.locator('#choix .colonne[data-n=cm2] select').input_value() == '1' and p.locator('#choix .colonne[data-n=cm1] [aria-pressed=true]').count() == 0, 'un niveau peut prendre un autre chapitre'); p.click('#choix [data-f]')
    t(p.locator(col('e', 'cm1') + ' li').count() == 1 and p.locator(col('e', 'cm2') + ' li').count() == 2 and p.locator('.colonne .items .niv').count() == 0, 'rangées dans les bonnes colonnes')
    p.click(col('e', 'cm2') + ' [data-m="1"]:not([disabled])'); t([i['n'] for i in menu(p)['e']] == [M[0]['n'], M[2]['n'], M[1]['n']], 'l’ordre change dans une colonne sans toucher l’autre'); t(p.locator(col('e', 'cm1') + ' [data-m]:not([disabled])').count() == 0, 'seul dans sa colonne : ni ↑ ni ↓')
    # ── Entraînement ensemble, avec les réglages de chaque appli
    p.click('[data-demi=matin] [data-sec=x] .pourtous'); p.click('#choix [data-a=edl]'); p.click('#choix [data-c] >> nth=0'); p.wait_for_function("document.querySelectorAll('#choix .exos').length === 2", timeout=40000)
    for n in ('cm1', 'cm2'): p.click(f'#choix .colonne[data-n={n}] [data-t]'); p.wait_for_selector('#reglage [data-o]:not([disabled])', timeout=30000); t(f'/{n}/edl/' in p.locator('.cadrereg iframe').get_attribute('src'), f'réglages de l’appli de {n}'); p.click('#reglage [data-o]'); p.wait_for_selector('#reglage', state='hidden')
    p.click('#choix [data-f]'); X = menu(p)['x']; t([(i['a'], i['t']) for i in X] == [('edl@cm1', 'c'), ('edl', 'c')] and X[0]['c'] == X[1]['c'], 'un « En classe » par niveau, sur le même chapitre')
    # ── Leçon pour toute la classe, modelage par niveau
    p.click('[data-demi=matin] [data-sec=l] .pourtous'); p.click('#choix .nivs [data-niv=cm2]'); p.click('#choix [data-a=emc]'); p.click('#choix [data-c] >> nth=1'); p.click('#choix [data-f]'); L = menu(p)['l']; t(len(L) == 1 and L[0]['a'] == 'emc' and L[0]['g'] == 1 and 'Toute la classe' in p.locator('[data-demi=matin] [data-sec=l] .communs').inner_text(), 'une leçon pour toute la classe, prise en CM2')
    p.click(col('l', 'cm1') + ' .ajoutn'); t('CM1' in p.locator('#choixt').inner_text() and p.locator('#choix [data-a]').count() == 4, 'choisir pour un seul niveau'); p.click('#choix [data-a="geometrie@cm1"]'); p.click('#choix [data-c] >> nth=0'); p.click('#choix [data-f]'); t(len(menu(p)['l']) == 2, 'elle s’ajoute à la leçon commune, sans la remplacer')
    for n, a in (('cm1', 'geometrie@cm1'), ('cm2', 'geometrie')): p.click(col('m', n) + ' .ajoutn'); p.click(f'#choix [data-a="{a}"]'); p.click('#choix [data-c] >> nth=0'); p.wait_for_selector('#exos [data-n]', timeout=30000); p.click('#exos [data-n] >> nth=0')
    t([i['a'] for i in menu(p)['m']] == ['geometrie@cm1', 'geometrie'], 'un modelage par niveau')
    # ── Rythme
    p.click('[data-demi=matin] [data-sec=l] .rythme [data-v="0"]'); t(presse(p, 'l') == 'Chacun son rythme' and presse(p, 'm') == 'Ensemble' and menu(p)['k'] == {'l': 0} and p.locator('[data-demi=matin] [data-sec=l] .pourtous').count() == 0, 'rythme choisi partie par partie'); t(p.locator('[data-demi=matin] [data-sec=l] .communs li').count() == 1, 'la leçon commune n’est pas perdue')
    t(p.locator('#resume').inner_text() == 'CM1 : 4, CM2 : 4, toute la classe : 1.', p.locator('#resume').inner_text()); t(large(p), 'rien ne dépasse'); p.evaluate("document.querySelector('#toast').classList.remove('on')"); p.screenshot(path=CAP / '3-menu.png', full_page=True)
    p.click('[data-demi=aprem] [data-sec=l] .colonne[data-n=cm1] .ajoutn'); p.click('#choix [data-a="histoire@cm1"]'); p.click('#choix [data-c] >> nth=0'); p.click('#choix [data-f]'); t(len(menu(p, 'aprem')['l']) == 1 and len(menu(p)['l']) == 2, 'l’après-midi est séparé du matin')
    p.click('#lien'); lien = p.input_value('#lienvu'); av = [menu(p), menu(p, 'aprem')]; t('-tous.' in lien and ';k:l0' in lien, f'lien {lien}')
    # ── Retour à un seul niveau : rien n'est perdu
    p.click('#maclasse [data-niv=cm1]'); t(p.locator('.colonne:visible').count() == 0 and p.locator('[data-demi=matin] [data-sec=e] .items li').count() == 3 and [menu(p), menu(p, 'aprem')] == av, 'retour au CM2 seul : l’écran simple, le menu entier'); p.click('#maclasse [data-niv=cm1]'); t(p.locator(col('e', 'cm1') + ' li').count() == 1, 'et les colonnes reviennent')
    p.reload(); t(p.locator('#maclasse [aria-pressed=true]').all_inner_texts() == ['CM1', 'CM2'], 'classe à deux niveaux retenue'); c.close()
    c, p = neuf(390, 800, is_mobile=True, has_touch=True); p.goto(lien); pret(p, 'edl@cm1', 'numeration'); p.click('#maclasse [data-niv=cm1]'); t([menu(p), menu(p, 'aprem')] == av, 'lien : même menu dans un navigateur neuf'); t(large(p) and p.locator('.colonne h4:visible').count() == 20, 'téléphone : colonnes l’une sous l’autre, avec leur niveau'); p.screenshot(path=CAP / '4-telephone.png', full_page=True); c.close()
    # ── Trois niveaux, à cheval sur deux cycles ; chapitres différents d'un niveau à l'autre
    c, p = neuf(1280, 800); V = json.loads((SITES[urlparse(SITE).hostname] / 'catalogue.json').read_text(encoding='utf8')); ce2 = json.loads(json.dumps(V['niveaux'][0])); ce2.update(id='ce2', nom='CE2', couleur='#9a4a06'); V['niveaux'].insert(0, ce2)
    c.route(SITE + '/catalogue.json', lambda r: r.fulfill(status=200, body=json.dumps(V), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
    p.goto(DMC); p.click('#maclasse [data-niv=ce2]'); t(presse(p, 'l') == 'Chacun son rythme' and presse(p, 'e') == 'Chacun son rythme', 'deux cycles : « Chacun son rythme » au départ'); p.click('#maclasse [data-niv=cm1]'); pret(p, 'numeration@ce2', 'numeration@cm1', 'numeration'); t(p.locator('[data-demi=matin] .entetes .niv').all_inner_texts() == ['CE2', 'CM1', 'CM2'] and large(p), 'trois colonnes, dans l’ordre des classes')
    p.evaluate("async () => { const K = await import('/js/catalogue.js'); const a = K.appliDe('numeration@ce2'); a.chapitres = a.chapitres.filter(([id]) => id !== '3').map(([id, t]) => [id, t + ' (CE2)']); }")
    p.click('[data-demi=matin] [data-sec=e] .rythme [data-v="1"]'); p.click('[data-demi=matin] [data-sec=e] .pourtous'); p.click('#choix [data-a=numeration]'); t('CE2 : ' in p.locator('#choix [data-c="1"]').inner_text() and 'CE2 : ' not in p.locator('#choix [data-c="3"]').inner_text(), 'titres différents : écrits niveau par niveau'); p.click('#choix [data-c="3"]')
    t(p.locator('#choix .colonne[data-n=ce2] select').input_value() == '' and 'Pas de chapitre 3 en CE2' in p.locator('#choix .colonne[data-n=ce2]').inner_text(), 'chapitre absent à un niveau : à choisir'); p.select_option('#choix .colonne[data-n=ce2] select', '2'); t(p.locator('#choix .colonne[data-n=cm1] select').input_value() == '3', 'les autres gardent le leur'); p.fill('#choix .cle .clel input', MDP); p.click('#choix .cle .btn:not(.oeil)')
    p.click('#choix [data-f]'); p.evaluate("location.hash = '#m=e:numeration@ce2.1.05,numeration@cm1.1.05,numeration@cm1.1.06,numeration.1.05;x:edl@ce2.1.c,edl@cm1.1.c,edl.1.c'"); p.wait_for_timeout(500); t(large(p), 'trois niveaux en 1280 : rien ne dépasse'); t(p.evaluate("[...document.querySelectorAll('.colonne li')].every(e => e.scrollWidth <= e.clientWidth + 1)"), 'cartes entières dans leur colonne'); p.screenshot(path=CAP / '5-trois.png', full_page=True)
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
