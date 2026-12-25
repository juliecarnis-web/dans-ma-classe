"""Sert les vrais dossiers aux VRAIES adresses https (interceptées par Playwright) : les origines sont celles du site en ligne.
DMC = ce site ; HISTOIRE et APPLIS = dossiers des applis. Une appli absente ne répond pas."""
import os, pathlib, mimetypes
from urllib.parse import urlparse, unquote
ICI = pathlib.Path(__file__).resolve().parent.parent
DMC = 'https://dans-ma-classe.vercel.app'
HOTES = {'orthographe': 'orthographe-cm2', 'edl': 'edl-cm2', 'vocabulaire': 'vocabulaire-cm2', 'comprehension': 'lecture-comprehension-cm2', 'calcul-mental': 'calcul-mental-cm2', 'calcul-pose': 'calculs-poses-cm2', 'problemes': 'reso-pb-cm2',
         'numeration': 'numeration-cm2', 'geometrie': 'geometrie-cm2', 'grandeurs': 'grandeurs-et-mesures-cm2', 'histoire': 'histoire-cm2', 'geographie': 'geographie-cm2', 'emc': 'emc-cm2'}
SITES = {'dans-ma-classe.vercel.app': ICI / 'public', 'histoire-cm2.vercel.app': pathlib.Path(os.environ.get('HISTOIRE', ICI.parent / 'histoire-cm2')) / 'public'}
# APPLIS : dossier qui contient les autres applis (un sous-dossier par identifiant : edl, geometrie…)
if os.environ.get('APPLIS'):
    for i, h in HOTES.items():
        if i != 'histoire' and (pathlib.Path(os.environ['APPLIS']) / i).is_dir(): SITES[f'{h}.vercel.app'] = pathlib.Path(os.environ['APPLIS']) / i / 'public'
def sert(route):
    u = urlparse(route.request.url); racine = SITES.get(u.hostname)
    if u.hostname and u.hostname.startswith('fonts.g'): return route.fulfill(status=200, content_type='text/css', body='')
    if not racine: return route.fulfill(status=200, content_type='text/html', body='<!DOCTYPE html><title>absente</title>')
    f = racine / unquote(u.path).lstrip('/')
    if f.is_dir(): f = f / 'index.html'
    if not f.is_file(): return route.fulfill(status=404, body='404')
    t = 'text/javascript' if f.suffix == '.js' else mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=f.read_bytes(), headers={'Content-Type': t, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'})
