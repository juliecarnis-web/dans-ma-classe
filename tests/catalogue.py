#!/usr/bin/env python3
"""Le catalogue du site : nouvelle appli, site hors ligne, catalogue douteux. ESSAI=… python3 tests/catalogue.py [captures]"""
import sys, json, tempfile, pathlib
from playwright.sync_api import sync_playwright, expect
from serveur import DMC, SITE, SITES, sert, lancer
from urllib.parse import urlparse
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
VRAI = json.loads((SITES[urlparse(SITE).hostname] / 'catalogue.json').read_text(encoding='utf8'))
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
def copie(f): x = json.loads(json.dumps(VRAI)); f(x, next(n for n in x['niveaux'] if n['id'] == 'cm2')['matieres']); return x
with sync_playwright() as pw:
    b = lancer(pw)
    def neuf():
        c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); return c, p
    def reponse(c, corps, statut=200): c.unroute(SITE + '/catalogue.json'); c.route(SITE + '/catalogue.json', lambda r: r.abort() if corps is None else r.fulfill(status=statut, body=corps if isinstance(corps, str) else json.dumps(corps), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
    pret = lambda p: p.wait_for_function("JSON.parse(localStorage.getItem('dans-ma-classe:chap:histoire') || '{}').pont === true", timeout=40000)
    noms = lambda p: p.locator('#choix [data-a]').evaluate_all('l => l.map(e => e.dataset.a)')
    # ── Première visite, site muet : le menu du lien n'est pas perdu
    c, p = neuf(); reponse(c, None); p.goto(DMC + '/#m=l:histoire.02;x:sciences.1.c'); expect(p.locator('.items li')).to_have_count(2); p.click('[data-sec=l] .ajout'); expect(p.locator('#choix')).to_contain_text('ne répond pas', timeout=20000); p.screenshot(path=CAP / '1-hors-ligne.png')
    c.unroute(SITE + '/catalogue.json'); p.click('#choix [data-re]'); expect(p.locator('#choix [data-a]')).to_have_count(13, timeout=20000); t(True, 'site muet : message, puis « Réessayer »'); p.click('#choix [data-f]'); pret(p)
    t(p.locator('[data-sec=l] .perdu').count() == 0 and 'Histoire' in p.locator('[data-sec=l] li').inner_text(), 'le menu du lien a attendu le catalogue'); t(p.locator('[data-sec=x] .perdu').count() == 1, 'appli que le site n’a pas : signalée, pas effacée')
    p.click('#projeter'); p.wait_for_selector('.s-apprendre iframe', timeout=20000); p.click('#pap'); expect(p.locator('.s-classe .carte')).to_contain_text('n’existe plus'); t(True, 'projection : message clair pour cette appli'); p.click('#pqu')
    # ── Hors ligne ensuite : le dernier catalogue sert encore
    reponse(c, None); p.reload(); p.click('[data-sec=l] .ajout'); t(len(noms(p)) == 13, 'site muet un autre jour : dernier catalogue gardé'); p.click('#choix [data-f]')
    # ── Une nouvelle appli, dans une nouvelle matière : rien à changer dans le portail
    x = copie(lambda x, m: m.append({'nom': 'Arts <b>&', 'couleur': '#ffe066', 'applis': [{'id': 'sciences', 'nom': 'Sciences', 'logo': 'logos/sciences.png', 'url': 'cm2/emc/'}, {'id': 'musique', 'nom': 'Musique', 'logo': None, 'url': None}]}))
    reponse(c, x); p.reload(); p.wait_for_function("JSON.parse(localStorage.getItem('dans-ma-classe:chap:sciences') || '{}').pont === true", timeout=40000); p.click('[data-sec=l] .ajout'); t(noms(p)[-1] == 'sciences' and len(noms(p)) == 14 and p.locator('#choix h3').last.inner_text() == 'Arts <b>&', 'nouvelle appli et nouvelle matière : affichées toutes seules'); p.screenshot(path=CAP / '2-nouvelle-appli.png')
    p.click('#choix [data-a=sciences]'); t(p.locator('#choix [data-c]').count() > 0, 'ses chapitres sont là'); p.click('#choix [data-f]')
    # ── Une appli ajoutée puis retirée ; ordre du site
    reponse(c, copie(lambda x, m: m.reverse())); p.reload(); p.wait_for_timeout(1500); p.click('[data-sec=l] .ajout'); t(p.locator('#choix h3').first.inner_text() == 'Matières à faible horaire' and len(noms(p)) == 13, 'l’ordre suit celui du site'); p.click('#choix [data-f]')
    # ── Catalogues douteux : ignorés, le précédent reste
    avant = p.evaluate("localStorage.getItem('dans-ma-classe:catalogue:cycle3')")
    def url(u): return copie(lambda x, m: m[0]['applis'][1].update(url=u))
    for nom, corps in {'autre adresse': url('https://pirate.example/'), 'adresse //': url('//pirate.example/a/'), 'adresse ..': url('../../x/'), 'javascript': url('javascript:alert(1)'), 'logo étranger': copie(lambda x, m: m[0]['applis'][1].update(logo='https://pirate.example/a.png')),
                       'couleur': copie(lambda x, m: m[0].update(couleur='red;background:url(x)')), 'autre site': {**VRAI, 'site': 'pirate'}, 'autre version': {**VRAI, 'v': 2}, 'illisible': '<html>', 'vide': 'null'}.items():
        reponse(c, corps); p.reload(); p.wait_for_timeout(500); t(p.evaluate("localStorage.getItem('dans-ma-classe:catalogue:cycle3')") == avant and 'pirate' not in p.content(), f'catalogue refusé : {nom}')
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
