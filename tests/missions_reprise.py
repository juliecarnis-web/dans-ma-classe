#!/usr/bin/env python3
"""Missions en cours, du mardi au jeudi (vrai module Missions) : ESSAI=… MDP=… python3 tests/missions_reprise.py [captures]"""
import sys, tempfile, pathlib
from playwright.sync_api import sync_playwright
from serveur import DMC, MDP, sert, lancer
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
DATE = "(() => { const D = Date, d = new D('%s').getTime() - D.now(); globalThis.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + d); } static now() { return D.now() + d; } }; })()"
with sync_playwright() as pw:
    b = lancer(pw); etat = None
    def ouvre(jour, url=DMC + '/', w=1366, h=768):
        """Un navigateur rouvert ce jour-là : seul ce que le site a enregistré est retrouvé."""
        c = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', storage_state=etat); c.route('**/*', sert); c.add_init_script(DATE % jour); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); p.goto(url); p.wait_for_function("['edl', 'numeration'].every(a => JSON.parse(localStorage.getItem('dans-ma-classe:chap:' + a) || '{}').pont === true)", timeout=60000); p.wait_for_timeout(200); return c, p
    menu = lambda p, d='matin': p.evaluate("d => JSON.parse(localStorage.getItem('dans-ma-classe:menu') || '{}')[d]?.t ?? []", d); cours = lambda p: p.evaluate("JSON.parse(localStorage.getItem('dans-ma-classe:missions-cours') || '[]')")
    mod = lambda p: p.locator('iframe.devant').element_handle().content_frame()
    def projette(p, fin='', mdp=True):
        p.click('#projeter' + fin)
        if mdp: p.fill('#serrure .cle .clel input', MDP); p.click('#serrure .cle .btn:not(.oeil)')
        if p.locator('#projection').is_hidden(): p.wait_for_selector('#projection .scene', timeout=60000)
        if p.locator('.cahier').count(): p.click('#pap')
        p.wait_for_selector('iframe.devant', timeout=60000); mod(p).wait_for_selector('#tab .ph'); p.wait_for_timeout(200)
    def ferme(p): p.click('#pqu'); p.wait_for_timeout(200)
    voit = lambda p: [mod(p).locator('.ph').all_text_contents(), mod(p).locator('.papier').all_inner_texts(), mod(p).locator('[data-se][aria-pressed=true]').inner_text()]
    # ── Mardi : « Le jeu de cour », prix à virgule, niveaux 1 et 2, séance 1
    c, p = ouvre('2027-01-05T09:00:00', DMC + '/#m=e:edl.01.10;t:cm2.jeu.1-2-3.1..1'); t(p.locator('#cours').is_hidden(), 'rien de projeté : pas de liste'); projette(p); mod(p).click('[data-vu="2"]'); p.wait_for_timeout(200); mardi = voit(p); t(len(mardi[0]) == 2 and '7,50' in mardi[1][0] and mardi[2] == 'Séance 1', f'mardi : deux niveaux, prix à virgule {mardi[2]}'); ferme(p)
    t(menu(p) == [{'v': 'cm2', 'i': 'jeu', 'n': [1, 2], 's': 1, 'd': 1}], f'le menu suit les niveaux changés au tableau {menu(p)}'); t(cours(p) == [{'v': 'cm2', 'i': 'jeu', 'n': [1, 2], 's': 1, 'd': 1, 'nb': 3, 'debut': '2027-01-05', 'vu': '2027-01-05'}], f'en cours : des identifiants et des dates {cours(p)}')
    s = p.locator('#cours').inner_text(); t('aujourd’hui' in s and 'séance 1 sur 3' in s and 'Remettre en séance 1' in s and p.locator('#cours .btn:disabled').count() == 1, 'le même jour : la même séance, déjà au menu'); t('séparée de celle du module Missions' in s, 'dit que les deux listes sont séparées'); p.screenshot(path=CAP / '1-mardi.png'); etat = c.storage_state(); c.close()
    # ── Jeudi : navigateur rouvert, autre menu
    c, p = ouvre('2027-01-07T08:30:00', DMC + '/#m=e:numeration.1.12&a=l:edl.02'); s = p.locator('#cours').inner_text(); t(menu(p) == [] and 'mardi 5 janvier' in s and 'Reprendre en séance 2' in s and 'Mission croisée' in s and 'Le jeu de cour' not in s, f'jeudi : séance suivante, titre caché avant le mot de passe {s[:160]}'); p.screenshot(path=CAP / '2-jeudi.png')
    p.click('#cours [data-d=aprem]'); t(menu(p, 'aprem') == [{'v': 'cm2', 'i': 'jeu', 'n': [1, 2], 's': 2, 'd': 1}] and menu(p) == [], 'un bouton : au menu de l’après-midi, en séance 2'); t(p.evaluate("document.activeElement.id") == 'projeter-a', 'prêt à projeter')
    p.click('#projeter-a'); p.fill('#serrure .cle .clel input', MDP); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_selector('.s-apprendre iframe', timeout=60000); p.keyboard.press('ArrowRight'); p.wait_for_selector('iframe.devant', timeout=30000); mod(p).wait_for_selector('#tab .ph'); p.wait_for_timeout(200); jeudi = voit(p); t(jeudi[0] == mardi[0] and jeudi[1] == mardi[1] and jeudi[2] == 'Séance 2', 'jeudi : mêmes phrases, même document, séance 2'); p.screenshot(path=CAP / '3-seance2.png'); mod(p).click('[data-se="2"]'); p.wait_for_timeout(200); ferme(p)
    x = cours(p)[0]; t([x['s'], x['debut'], x['vu']] == [3, '2027-01-05', '2027-01-07'] and menu(p, 'aprem')[0]['s'] == 3, f'séance changée au tableau : notée {x}'); t('Le jeu de cour' in p.locator('#cours').inner_text(), 'titre après le mot de passe')
    s = p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}, location.href])"); t(not any(q[:25] in s for q in mardi[0]) and 'jeu de cour' not in s and MDP not in s, 'ni phrase ni titre enregistrés'); etat = c.storage_state(); c.close()
    # ── La semaine suivante : tout est fait
    c, p = ouvre('2027-01-12T09:00:00'); s = p.locator('#cours').inner_text(); t('Toutes les séances sont faites' in s and 'séance 3 sur 3' in s, 'finie : le dit, sans séance 4'); p.click('#cours [data-te]'); t(cours(p) == [] and p.locator('#cours').is_hidden(), 'terminée : retirée'); p.click('#toast button'); t(len(cours(p)) == 1 and p.locator('#cours').is_visible(), 'annuler'); p.click('#cours [data-te]'); t(menu(p, 'aprem') != [], 'le menu n’est pas touché')
    # Trois au plus, la dernière d'abord
    p.evaluate("location.hash = '#m=t:cm2.edl-00.1.1...edl~00,cm2.ordres.2.1...edl~02,cm2.edl-01.1-2.1...edl~01,cm2.edl-03.3.1...edl~03'"); p.wait_for_timeout(300); projette(p)
    for k in (2, 3, 4): p.click('#pap'); p.wait_for_function("k => document.querySelector('#pno').textContent.startsWith(k + ' /')", arg=k); p.wait_for_timeout(500); p.wait_for_selector('iframe.devant')
    ferme(p); t([x['i'] for x in cours(p)] == ['edl-03', 'edl-01', 'ordres'] and p.locator('#cours li').count() == 3, f'les trois dernières {[x["i"] for x in cours(p)]}'); p.screenshot(path=CAP / '4-trois.png'); etat = c.storage_state(); c.close()
    c, p = ouvre('2027-01-14T09:00:00', w=390, h=800); t(p.evaluate("document.documentElement.scrollWidth <= innerWidth"), 'téléphone : rien ne dépasse'); p.click('#cours li:nth-child(2) [data-d=matin]'); T = menu(p); t(len(T) == 4 and [x['s'] for x in T if x['i'] == 'edl-01'] == [2] and p.locator('#cours li:nth-child(2) .btn:disabled').count() == 1, 'déjà au menu : elle change de séance, sans doublon')
    # Mission disparue, liste abîmée
    p.evaluate("localStorage.setItem('dans-ma-classe:missions-cours', JSON.stringify([{ v: 'cm2', i: 'disparue', n: [1], s: 1, nb: 2, debut: '2027-01-12', vu: '2027-01-12' }, 4, { v: 'x' }]))"); p.reload(); p.wait_for_selector('#cours li'); p.click('#ouvrir'); p.fill('#serrure .cle .clel input', MDP); p.click('#serrure .cle .btn:not(.oeil)'); p.wait_for_selector('#serrure .ok', timeout=60000); p.wait_for_timeout(300); p.click('#serrure [data-f]'); s = p.locator('#cours').inner_text(); t(p.locator('#cours li').count() == 1 and 'n’existe plus' in s and p.locator('#cours [data-re]').count() == 0, 'mission disparue : signalée, à retirer'); p.click('#cours [data-te]'); t(p.locator('#cours').is_hidden(), 'retirée'); c.close()
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
