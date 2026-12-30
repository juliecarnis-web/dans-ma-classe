"""Sert les vrais dossiers aux VRAIES adresses https (interceptées par Playwright) : les origines sont celles du site en ligne.
ESSAI = site d'essai fabriqué par « npm run essai » dans une copie de l'atelier (essai/cycle3), puis chiffré avec un mot de passe de test (MDP).
CHROMIUM = autre navigateur que celui de Playwright (facultatif)."""
import os, re, pathlib, mimetypes
from urllib.parse import urlparse, unquote
ICI = pathlib.Path(__file__).resolve().parent.parent
DMC = 'https://dans-ma-classe.vercel.app'
SITE = re.search(r"id: 'cycle3', url: '([^']+)'", (ICI / 'public/js/sites.js').read_text(encoding='utf8')).group(1).rstrip('/')
MDP = os.environ.get('MDP', 'mot de passe de test')
HOTES = ['orthographe', 'edl', 'vocabulaire', 'comprehension', 'calcul-mental', 'calcul-pose', 'problemes', 'numeration', 'geometrie', 'grandeurs', 'histoire', 'geographie', 'emc']
SITES = {urlparse(DMC).hostname: ICI / 'public', urlparse(SITE).hostname: pathlib.Path(os.environ.get('ESSAI', ICI.parent / 'ecosysteme-socle/essai/cycle3')) / 'public'}
def lancer(pw):
    x = os.environ.get('CHROMIUM'); return pw.chromium.launch(executable_path=x, args=['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader']) if x else pw.chromium.launch()
def sert(route):
    u = urlparse(route.request.url); racine = SITES.get(u.hostname)
    if not racine: return route.fulfill(status=200, content_type='text/html', body='<!DOCTYPE html><title>absente</title>')
    f = racine / unquote(u.path).lstrip('/')
    if f.is_dir(): f = f / 'index.html'
    if not f.is_file(): return route.fulfill(status=404, body='404')
    t = 'text/javascript' if f.suffix == '.js' else mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    h = {'Content-Type': t, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'}
    if u.path == '/catalogue.json': h['Access-Control-Allow-Origin'] = '*'
    route.fulfill(status=200, body=f.read_bytes(), headers=h)
def missions_partout(c, niveaux):
    """Le module Missions du CM2, publié aussi pour d'autres niveaux (faux, comme le CM1 du site d'essai)."""
    import json
    d = SITES[urlparse(SITE).hostname]; V = json.loads((d / 'catalogue.json').read_text(encoding='utf8')); base = next(n for n in V['niveaux'] if n['id'] == 'cm1')
    for n in niveaux:
        if not any(x['id'] == n for x in V['niveaux']): V['niveaux'].insert(0, {**json.loads(json.dumps(base)), 'id': n, 'nom': n.upper(), 'couleur': '#9a4a06'})
        next(x for x in V['niveaux'] if x['id'] == n)['missions'] = f'{n}/missions/'
        def f(route, n=n):
            x = d / 'cm2/missions' / (urlparse(route.request.url).path.split('/missions/', 1)[1] or 'index.html')
            route.fulfill(status=200, body=x.read_bytes(), headers={'Content-Type': {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json'}.get(x.suffix, 'application/octet-stream')}) if x.is_file() else route.fulfill(status=404)
        c.route(f'{SITE}/{n}/missions/**', f)
    c.route(SITE + '/catalogue.json', lambda r: r.fulfill(status=200, body=json.dumps(V), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
SITE2 = 'https://cycle2.essai.invalid'
def deux_sites(c, panne=False):
    """Un second site, « Cycle 2 », qui publie un CE2 (les faux CM1 du site d'essai, à une autre adresse)."""
    import json
    d = SITES[urlparse(SITE).hostname]; SITES[urlparse(SITE2).hostname] = d; V = json.loads((d / 'catalogue.json').read_text(encoding='utf8')); n = next(x for x in V['niveaux'] if x['id'] == 'cm1')
    V.update(site='cycle2', nom='Écosystème Cycle 2', niveaux=[{**n, 'id': 'ce2', 'nom': 'CE2', 'couleur': '#9a4a06'}])
    js = (ICI / 'public/js/sites.js').read_text(encoding='utf8').replace('\n];', f"\n  {{ id: 'cycle2', url: '{SITE2}/' }},\n];")
    c.route(DMC + '/js/sites.js', lambda r: r.fulfill(status=200, body=js, headers={'Content-Type': 'text/javascript'}))
    c.route(SITE2 + '/catalogue.json', lambda r: r.abort() if panne else r.fulfill(status=200, body=json.dumps(V), headers={'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'}))
