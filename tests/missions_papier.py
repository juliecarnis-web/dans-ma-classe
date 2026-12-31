#!/usr/bin/env python3
"""Feuilles de mission (vrai module) : ESSAI=… MDP=… python3 tests/missions_papier.py [captures]"""
import sys, tempfile, pathlib, subprocess
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
from serveur import DMC, MDP, SITE, SITES, sert, lancer, missions_partout
CAP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); CAP.mkdir(exist_ok=True); ok, rates, E = 0, [], []
def t(c, m):
    global ok
    if c: ok += 1
    else: rates.append(m); print('✗', m, flush=True)
net = lambda s: ' '.join(s.split())
with sync_playwright() as pw:
    b = lancer(pw)
    def ouvre(classe, url, deux=False):
        c = b.new_context(viewport={'width': 1366, 'height': 768}, locale='fr-FR'); c.route('**/*', sert)
        if deux: missions_partout(c, ['cm1'])
        c.add_init_script("window.print = () => { window.titres = [...(window.titres ?? []), document.title]; dispatchEvent(new Event('beforeprint')); };" + f"localStorage.getItem('dans-ma-classe:classe') || localStorage.setItem('dans-ma-classe:classe', '{classe}')"); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e))); p.goto(DMC + url); p.wait_for_function("JSON.parse(localStorage.getItem('dans-ma-classe:chap:edl') || '{}').pont === true", timeout=60000); p.wait_for_timeout(300); return c, p
    cle = lambda p: (p.fill('#serrure .cle .clel input', MDP), p.click('#serrure .cle .btn:not(.oeil)')); fini = lambda p: (expect(p.locator('#toast')).to_contain_text('fenêtre d’impression', timeout=60000), p.wait_for_timeout(100)); efface = lambda p: p.evaluate("document.querySelector('#toast').textContent = ''")
    def pdf(p, nom): p.pdf(path=CAP / nom, prefer_css_page_size=True); return [net(x) for x in subprocess.run(['pdftotext', '-layout', CAP / nom, '-'], capture_output=True, text=True).stdout.split('\f')[:-1]]
    c, p = ouvre('["cm2"]', '/#m=e:edl.01.10;t:cm2.edl-00.1-2-3.1,cm2.jeu.2.1..1,cm2.podcast.1.1.02'); t(p.locator('#feuilles [data-v]').count() == 1 and p.locator('#feuilles-a').is_hidden(), 'un bouton, seulement s’il y a une mission'); t(p.locator('#pdf').is_visible(), 'le PDF des évaluations est toujours là')
    p.click('#feuilles [data-v]'); cle(p); fini(p); L = p.evaluate("async () => (await import('/js/pont.js')).missionsDe('*cm2')"); de = {m['id']: m for m in L}; P = pdf(p, 'cm2.pdf'); t(len(P) == 5, f'une page par niveau de mission {len(P)}')
    voulu = [de['edl-00']['niveaux'][k]['phrase'] for k in range(3)] + [de['jeu']['niveaux'][1]['phrase']]; t(all(net(v) in x for v, x in zip(voulu, P)), 'chaque page a sa phrase'); t(all(f'niveau {n}' in x and 'CM2' in x and 'Équipe' in x and 'Date' in x for n, x in zip((1, 2, 3, 2, 1), P)), 'niveau de classe, niveau de la mission, équipe, date'); t('7,50' in P[3], 'document avec le bon prix')
    t(p.evaluate('titres.at(-1)').startswith('Missions matin ') and '5 feuilles' in p.locator('#toast').inner_text(), 'nom du fichier'); t(p.locator('#papier').is_hidden() and p.locator('#feuilles [data-v]').is_enabled(), 'invisible à l’écran, bouton rendu')
    subprocess.run(['pdftoppm', '-r', '60', '-png', CAP / 'cm2.pdf', CAP / 'cm2']); efface(p); p.click('#pdf'); fini(p); t(p.locator('#papier .pex').count() == 1 and p.locator('#papier .pclasse').count() == 0, 'les évaluations s’impriment comme avant')
    # Les 144 missions, aux trois niveaux : chacune tient sur sa page, sans devenir petite
    r = p.evaluate("""async () => { const P = await import('/js/pont.js'), A = await import('/js/papier.js'), z = document.querySelector('#papier'), M = P.missionsDe('*cm2'), out = []; z.hidden = false;
      for (const m of M) { const L = await P.feuilles('*cm2', { i: m.id, n: [1, 2, 3], c: m.auChoix ? '02' : undefined, d: 1 }); await A.preparerMissions(z, L.map((fiche) => ({ fiche, classe: 'CM2' }))); z.querySelectorAll('.ppage').forEach((e, k) => { const f = e.querySelector('.fiche'), x = f.shadowRoot.firstElementChild; out.push([m.id + ' ' + (k + 1), e.getBoundingClientRect().height / 96 * 25.4, Number(x.style.zoom), x.scrollWidth <= x.clientWidth + 1]); }); }
      z.innerHTML = ''; z.hidden = true; return out; }"""); t(len(r) == 3 * len(L) and all(x[1] <= 283.1 and x[3] for x in r), f'{len(r)} feuilles : une page chacune {[x for x in r if x[1] > 283.1 or not x[3]][:4]}'); t(min(x[2] for x in r) >= 1, f'jamais réduites {min(r, key=lambda x: x[2])}')
    s = p.evaluate("JSON.stringify([{...localStorage}, {...sessionStorage}])"); t(not any(n['phrase'][:25] in s for m in L for n in m['niveaux']), 'aucune phrase enregistrée'); p.click('#feuilles [data-v]'); p.wait_for_timeout(1500); p.click('#fermer'); t(p.locator('#papier').inner_html() == '', 'verrouiller vide la feuille'); c.close()
    # ── Plusieurs niveaux de classe
    c, p = ouvre('["cm1","cm2"]', '/#m=t:cm1.edl-01.1-2.1,cm2.num-1.3.1,cm2-tous.jeu.1.1', True); t(p.locator('#feuilles [data-v]').all_inner_texts() == ['CM1', 'CM2', 'Toute la classe'], f'un bouton par niveau de classe {p.locator("#feuilles [data-v]").all_inner_texts()}'); p.screenshot(path=CAP / 'menu.png'); p.click('#feuilles [data-v=cm1]'); cle(p); fini(p); P = pdf(p, 'cm1.pdf'); t(len(P) == 2 and all('CM1' in x and 'CM2' not in x for x in P) and p.evaluate('titres.at(-1)').startswith('Missions CM1 matin '), 'CM1 : ses feuilles seulement'); efface(p); p.click('#feuilles [data-v=tous]'); fini(p); P = pdf(p, 'tous.pdf'); t(len(P) == 1 and 'CM1 · CM2' in P[0], 'toute la classe : les deux niveaux écrits'); c.close()
    # ── Un module qui répond de travers : trop de fiches, forme fausse, ou balises dangereuses
    vrai = (SITES[urlparse(SITE).hostname] / 'cm2/missions/js/missions.js').read_text(encoding='utf8'); fin = 'return{ok:true,fiches}'; assert vrai.count(fin) == 1
    for quoi, faux in (('trop', 'return{ok:true,fiches:[...fiches,fiches[0]]}'), ('forme', 'return{ok:true,fiches:fiches.map(f=>({...f,html:3}))}'), ('piege', "return{ok:true,fiches:fiches.map(f=>({...f,html:f.html+'<script>top.pirate=1</script><img src=x onerror=window.pirate=1><iframe src=https://x.fr></iframe>'}))}")):
        c, p = ouvre('["cm2"]', '/#m=t:cm2.edl-00.1.1'); c.route('**/missions/js/missions.js', (lambda corps: lambda r: r.fulfill(status=200, content_type="text/javascript", body=corps))(vrai.replace(fin, faux))); p.reload(); p.wait_for_function("JSON.parse(localStorage.getItem('dans-ma-classe:chap:edl') || '{}').pont === true", timeout=60000); p.click('#feuilles [data-v]'); cle(p)
        if quoi == 'piege': fini(p); t(p.evaluate("(() => { const r = document.querySelector('#papier .fiche').shadowRoot; return !window.pirate && !r.querySelector('script, iframe, [onerror], img[src]') && !!r.querySelector('.ph'); })()"), 'balises dangereuses retirées')
        else: expect(p.locator('#toast')).to_contain_text('pas pu être préparées', timeout=60000); t(p.evaluate('!window.titres') and p.locator('#papier').is_hidden(), f'réponse refusée : {quoi}')
        c.close()
    # ── Mission disparue
    c, p = ouvre('["cm2"]', '/#m=t:cm2.disparue.1.1'); p.click('#feuilles [data-v]'); cle(p); expect(p.locator('#toast')).to_contain_text('n’existe plus', timeout=60000); t(p.locator('#feuilles [data-v]').is_enabled(), 'mission disparue : signalée'); c.close()
    t(not E, f'erreurs {E[:3]}'); b.close()
print(f'{"✓ " if not rates else ""}{ok} contrôles réussis, {len(rates)} échec(s).'); sys.exit(bool(rates))
