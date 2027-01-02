#!/usr/bin/env python3
"""Missions, dans le menu et le lien : ESSAI=(un site avec le module Missions) MDP=… python3 tests/missions.py [captures]"""
import sys, json, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, SITE, MDP, sert, lancer
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
Z, A = '[data-mis=matin]', '[data-mis=aprem]'
with sync_playwright() as pw:
    b = lancer(pw)
    def contexte(w=1366, h=768, cat=None):
        c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR'); c.route('**/*', sert)
        if cat: c.route(SITE + '/catalogue.json', lambda r: r.fulfill(status=200, body=json.dumps(cat(CATA())), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
        p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); return c, p
    from serveur import SITES; from urllib.parse import urlparse
    CATA = lambda: json.loads((SITES[urlparse(SITE).hostname] / 'catalogue.json').read_text(encoding='utf8'))
    pret = lambda p, l: p.wait_for_function("l => l.every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", arg=l, timeout=60000)
    ouvrir = lambda p, m, z='#choix': (p.fill(f'{z} .cle .clel input', m), p.click(f'{z} .cle .btn:not(.oeil)'))
    menu = lambda p, d='matin': p.evaluate("d => JSON.parse(localStorage.getItem('dans-ma-classe:menu'))[d]", d)
    c, p = contexte(); p.goto(DMC + '/#m=e:edl.01.10,numeration.1.12;l:histoire.02'); pret(p, ['edl', 'numeration', 'histoire', 'geometrie', 'problemes'])
    t(p.locator(Z).is_visible() and p.locator(A).is_visible() and 'Facultatif' in p.locator(Z).inner_text() and p.locator('.missions .items li').count() == 0, 'une partie Missions le matin et une l’après-midi, vides'); t(p.locator('#maclasse').count() == 1 and p.locator('.missions .num').all_inner_texts() == ['6', '6'], 'sixième partie')
    avant = menu(p); t('t' not in avant, 'menu sans mission : rien de plus')
    # ── Choisir : le mot de passe du site, une fois
    p.click(Z + ' [data-v=cm2]'); t(p.locator('#choix .cle .clel input').count() == 1 and 'Cycle 3' in p.locator('#choix label[for]').inner_text() and p.locator('.mdeux').count() == 0, 'missions protégées : mot de passe du site'); ouvrir(p, 'mauvais-mot-de-passe'); expect(p.locator('#choix .cmsg')).to_contain_text('incorrect', timeout=30000); ouvrir(p, MDP); p.wait_for_selector('.mdeux', timeout=30000)
    L = p.evaluate("async () => (await import('/js/pont.js')).missionsDe('*cm2')"); par = {tuple(m['chapitre'] or ()): m for m in L}; X = [m for m in L if not m['chapitre']]; H = p.locator('.mgauche section')
    t(len(L) >= 10 and H.count() == 3, f'{len(L)} missions, trois listes'); J = H.nth(0).locator('[data-i]').evaluate_all('l => l.map(e => e.dataset.i)'); t(J == [par[k]['id'] for k in (('edl', '01'), ('numeration', '1'), ('histoire', '02')) if k in par], f'd’abord les chapitres du jour {J}')
    t(sum(int(x.split()[-1]) for x in p.locator('.mapplis button').all_inner_texts()) == len(L) - len(X) and H.nth(2).locator('[data-i]').count() == len(X), 'toutes les missions sont rangées, une seule fois'); t(p.locator('.mvide').is_visible(), 'aucune choisie d’avance'); p.screenshot(path=CAP / '1-listes.png')
    m = par[('edl', '01')]; p.click(f'.mgauche [data-i="{m["id"]}"] >> nth=0'); F = p.locator('.mdetail'); T = F.locator('.mphrase').all_text_contents(); t(T == [n['phrase'] for n in m['niveaux']], 'les trois phrases, telles quelles'); t(F.locator('.mniv[aria-pressed=true]').count() == 3 and F.locator('[data-s]').count() == max(n['seances'] for n in m['niveaux']), 'niveaux et séances'); p.screenshot(path=CAP / '2-fiche.png')
    t(p.evaluate("(() => { const d = document.querySelector('#choix').getBoundingClientRect(); return d.top >= 0 && d.bottom <= innerHeight + 1 && document.querySelector('.mdetail').scrollWidth <= document.querySelector('.mdetail').clientWidth + 1; })()"), 'la fenêtre tient dans l’écran')
    [p.click(f'.mdetail [data-n="{k}"]') for k in (1, 2, 3)]; t(F.locator('[data-ok]').is_disabled() and 'au moins un niveau' in F.locator('[data-ok]').inner_text(), 'il faut au moins un niveau'); p.click('.mdetail [data-n="1"]'); t(F.locator('[data-s]').count() == m['niveaux'][0]['seances'], 'séances du niveau coché'); p.click('.mdetail [data-n="2"]'); p.click('.mdetail [data-s="2"]'); p.click('.mdetail [data-ok]')
    t(menu(p)['t'] == [{'v': 'cm2', 'i': m['id'], 'n': [1, 2], 's': 2, 'k': ['edl', '01']}] and {k: v for k, v in menu(p).items() if k != 't'} == avant, f'au menu, des identifiants seulement {menu(p)["t"]}'); q = p.locator(Z + ' .items li'); t(m['titre'].replace('\xa0', ' ') in q.inner_text().replace('\xa0', ' ') and 'Niveau 1' in q.inner_text() and 'Niveau 3' not in q.inner_text() and 'Séance 2' in q.inner_text(), 'carte : titre, niveaux, séance')
    t('1 mission' in p.locator('#resume').inner_text(), 'compte du menu'); p.screenshot(path=CAP / '3-menu.png', full_page=True)
    # ── Toutes les missions, par matière puis sous-domaine
    p.click(Z + ' [data-v=cm2]'); t(p.locator('.mdetail').inner_text().startswith('Choisissez') and p.locator(f'[data-i="{m["id"]}"] .mdeja').count() >= 1, 'déjà au menu : signalée'); p.click('.mapplis [data-b=numeration]'); N = [x for x in L if x['chapitre'] and x['chapitre'][0] == 'numeration']; t(p.locator('.mliste [data-i]').count() == len(N), 'missions de Numération')
    f = par.get(('numeration', '14'))
    if f: e = p.locator(f'.mliste [data-i="{f["id"]}"]'); t(e.locator('small').inner_text() == '14', 'chapitre inconnu de l’appli : son numéro, sans erreur'); e.click(); t('Numération 14' in F.locator('.note').first.inner_text(), 'nom de secours')
    # ── Croisées : ce qu'il faut avoir vu ; chapitre au choix ; prix au choix
    x = next(m for m in X if not m['auChoix'] and any(len(n['notions']) > 1 for n in m['niveaux'])); p.click(f'[data-i="{x["id"]}"]'); t(F.locator('.mniv small').count() == 3 and 'Il faut avoir vu' in F.inner_text() and not F.locator('[data-ok]').is_disabled(), 'croisée : les chapitres nécessaires, sans bloquer'); p.screenshot(path=CAP / '4-croisee.png')
    h = next(m for m in X if m['auChoix']); p.click(f'[data-i="{h["id"]}"]'); t(p.locator('select[data-c]').input_value() == '02', 'chapitre au choix : celui du jour est proposé'); p.select_option('select[data-c]', ''); t(F.locator('[data-ok]').is_disabled(), 'chapitre obligatoire'); p.select_option('select[data-c]', '01'); p.click('.mdetail [data-ok]'); t(menu(p)['t'][1]['c'] == '01' and 'k' not in menu(p)['t'][1] and menu(p)['t'][1]['n'] == [1, 2], 'croisée au menu, avec les niveaux cochés la dernière fois')
    y = next((m for m in L if m['docAuChoix']), None)
    if y: p.click(A + ' [data-v=cm2]'); p.click(f'[data-i="{y["id"]}"]'); t(p.locator('.mdetail [data-d="0"]').get_attribute('aria-pressed') == 'true', 'prix entiers par défaut'); p.click('.mdetail [data-d="1"]'); p.click('.mdetail [data-ok]'); t(menu(p, 'aprem')['t'][0]['d'] == 1, 'prix à virgule, l’après-midi')
    # ── Changer, déplacer, retirer
    p.click(Z + ' [data-q="0"]'); t(p.locator('.mdetail [data-s="2"]').get_attribute('aria-pressed') == 'true' and F.locator('.mniv[aria-pressed=true]').count() == 2, 'changer : les choix sont repris'); p.click('.mdetail [data-n="3"]'); p.click('.mdetail [data-s="1"]'); p.click('.mdetail [data-ok]'); t(menu(p)['t'][0]['n'] == [1, 2, 3] and menu(p)['t'][0]['s'] == 1 and len(menu(p)['t']) == 2, 'changée à sa place'); p.click(Z + ' [data-m="1"] >> nth=0'); t([x['i'] for x in menu(p)['t']] == [h['id'], m['id']], 'descendre')
    p.click(Z + ' [data-v=cm2]'); p.click(f'.mgauche [data-i="{m["id"]}"] >> nth=0'); p.click('.mdetail [data-ok]'); t(len(menu(p)['t']) == 2, 'choisie deux fois : une seule au menu')
    # ── Rien de secret dans le navigateur ni dans le lien
    p.click('#lien'); lien = p.input_value('#lienvu'); s = p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href, document.cookie])"); hors = p.evaluate("JSON.stringify([Object.entries({...localStorage}).filter(([k]) => !/^dans-ma-classe:chap:[a-z-]+$/.test(k)), {...sessionStorage}, location.href, document.cookie])"); t(not any(n['phrase'][:25] in s or n['phrase'][:25] in lien for m2 in L for n in m2['niveaux']) and not any(m2['titre'] in hors for m2 in L if len(m2['titre']) > 8) and MDP not in s, 'ni phrase, ni titre, ni mot de passe enregistrés'); t(f't:cm2.{h["id"]}' in lien and '&a=' in lien, f'lien {lien[-150:]}'); fin = p.evaluate("localStorage.getItem('dans-ma-classe:menu')"); c.close()
    # ── En classe : le lien, avant puis après le mot de passe
    c, p = contexte(); p.goto(lien); pret(p, ['edl', 'histoire']); p.wait_for_timeout(300); t(p.evaluate("localStorage.getItem('dans-ma-classe:menu')") == fin, 'le lien redonne le même menu'); s = p.locator(Z + ' .items').inner_text(); t('Étude de la langue 01' in s and 'Mission croisée' in s and m['titre'] not in s, f'avant le mot de passe : le chapitre, pas le titre {s}'); p.screenshot(path=CAP / '5-verrouille.png', full_page=True)
    p.click('#ouvrir'); t(p.locator('#serrure .clel input').count() == 1, 'une seule question pour les applis et les missions'); ouvrir(p, MDP, '#serrure'); expect(p.locator('#serrure .ok')).to_contain_text('Missions', timeout=60000); p.click('#serrure [data-f]'); t(m['titre'].replace('\xa0', ' ') in p.locator(Z + ' .items').inner_text().replace('\xa0', ' '), 'puis les titres'); p.click('#fermer'); t(m['titre'] not in p.locator(Z).inner_text() and p.locator('#cadres iframe').count() == 0, 'verrouiller : les titres disparaissent')
    # Une mission qui n'existe plus
    p.evaluate("location.hash = '#m=e:edl.01.10;t:cm2.disparue.1-2.1...edl~03'"); p.wait_for_timeout(300); p.click('#ouvrir'); ouvrir(p, MDP, '#serrure'); expect(p.locator('#serrure .ok')).to_contain_text('ouvertes', timeout=60000); p.click('#serrure [data-f]'); t('n’existe plus' in p.locator(Z + ' .items').inner_text() and p.locator('#projeter').is_enabled(), 'mission disparue : signalée, la journée continue'); p.click(Z + ' [data-q]'); t('n’existe plus' in p.locator('.mdetail').inner_text(), 'et à remplacer'); p.click('#choix [data-f]'); p.click(Z + ' [data-x]'); t('t' not in menu(p), 'retirée : le menu redevient celui d’avant'); c.close()
    # ── Seulement une mission ; téléphone
    c, p = contexte(390, 800); p.goto(DMC + '/#a=t:cm2.' + m['id'] + '.1-2-3.1...edl~01'); pret(p, ['edl']); t(p.locator('#projeter-a').is_enabled() and p.locator('#vider-a').is_visible() and p.locator('#lien').is_enabled(), 'une mission seule : menu non vide'); p.click(A + ' [data-q]'); ouvrir(p, MDP); p.wait_for_selector('.mdeux', timeout=30000); t(p.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('#choix').scrollWidth <= document.querySelector('#choix').clientWidth + 1"), 'téléphone : rien ne dépasse'); p.screenshot(path=CAP / '6-telephone.png'); c.close()
    # ── Sites sans missions
    def sans(v):
        def f(k):
            for n in k['niveaux']:
                n.pop('missions', None)
                if v != 'absent': n['missions'] = v
            return k
        return f
    for v in ('absent', None, 'https://x.fr/a/'):
        c, p = contexte(cat=sans(v)); p.goto(DMC + '/#m=e:edl.01.10'); pret(p, ['edl']); t(p.locator('.missions:visible').count() == 0 and p.locator('.bloc:visible').count() == 8 and menu(p) == {'e': [{'a': 'edl', 'c': '01', 'n': '10'}], 'm': [], 'l': [], 'x': []} and p.locator('#lien').is_enabled(), f'site sans missions ({v}) : rien ne change')
        if v is None: p.evaluate("m => { location.hash = '#m=t:cm2.' + m + '.1.1' }", m['id']); p.wait_for_timeout(300); t('Pas de missions en ligne' in p.locator(Z).inner_text() and p.locator('#ouvrir').count() == 0, 'mission d’un lien, sans module : signalée')
        c.close()
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
