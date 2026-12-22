"""Notify IndexNow of new, modified or removed sitemap URLs after successful deploy."""
import json, os, pathlib, subprocess, time
import urllib.request, urllib.error, urllib.parse
import xml.etree.ElementTree as ET
from hashlib import sha256

HOST = 'britainasks.org.uk'
BASE = 'https://' + HOST + '/'
KEY = pathlib.Path('.github/indexnow-key').read_text().strip()
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}

def urls(xml):
    return {u.text.strip() for u in ET.fromstring(xml).findall('s:url/s:loc', NS)
            if u.text and urllib.parse.urlparse(u.text.strip()).netloc == HOST
            and urllib.parse.urlparse(u.text.strip()).scheme == 'https'}

def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()

def previous_deployment():
    wid = os.environ.get('WORKFLOW_ID')
    if not wid:
        return None
    repo = os.environ['GITHUB_REPOSITORY']
    request = urllib.request.Request(f'https://api.github.com/repos/{repo}/actions/workflows/{wid}/runs?branch=main&status=success&per_page=30',
        headers={'Authorization': 'Bearer '+os.environ['GH_TOKEN'], 'Accept': 'application/vnd.github+json', 'User-Agent': 'Britain-Asks-IndexNow'})
    try:
        with urllib.request.urlopen(request, timeout=20) as res:
            runs = json.load(res)['workflow_runs']
        current = int(os.environ['CURRENT_RUN_ID'])
        for run in runs:
            if run['id'] < current and run['head_sha'] != os.environ['HEAD_SHA']:
                return run['head_sha']
    except (OSError, KeyError, ValueError) as exc:
        print('Could not determine previous deployment:', type(exc).__name__)
    return None

def page_path(url):
    path = urllib.parse.urlparse(url).path.lstrip('/')
    return path + 'index.html' if not path or path.endswith('/') else path

def changes(current, previous):
    if not previous:
        return current
    try:
        old = urls(git('show', previous+':sitemap.xml'))
        changed = set(git('diff', '--name-only', previous, 'HEAD').splitlines())
        # Shared website assets can affect every published page.
        shared = any(p.endswith('.js') or p.endswith('.css') or p.startswith('assets/') for p in changed if not p.startswith('.github/'))
        return (current ^ old) | {u for u in current & old if shared or page_path(u) in changed}
    except (subprocess.CalledProcessError, ET.ParseError):
        return current

def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent':'Britain-Asks-IndexNow','Cache-Control':'no-cache'}), timeout=15) as response:
        return response.read()

def main():
    current = urls(pathlib.Path('sitemap.xml').read_bytes())
    previous = previous_deployment()
    selected = sorted(changes(current, previous))
    if not selected:
        print('No public page changes.'); return
    # Verify deployed key and sitemap before notifying. Avoid submissions for a superseded release.
    for attempt in range(8):
        try:
            if fetch(BASE + KEY + '.txt').decode().strip() == KEY and urls(fetch(BASE + 'sitemap.xml')) == current:
                break
        except (OSError, ValueError, ET.ParseError):
            pass
        if attempt == 7:
            raise SystemExit('Published key/sitemap could not be verified; rerun from Actions after deployment.')
        time.sleep(15)
    for offset in range(0, len(selected), 10000):
        payload = {'host': HOST, 'key': KEY, 'keyLocation': BASE + KEY + '.txt', 'urlList': selected[offset:offset+10000]}
        req = urllib.request.Request('https://api.indexnow.org/indexnow', data=json.dumps(payload).encode(),
            headers={'Content-Type':'application/json; charset=utf-8','User-Agent':'Britain-Asks-IndexNow'}, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                if response.status not in (200, 202):
                    raise SystemExit(f'Unexpected IndexNow HTTP {response.status}')
                print(f'IndexNow received {len(payload["urlList"])} URLs (HTTP {response.status}); indexing is not guaranteed.')
        except urllib.error.HTTPError as exc:
            raise SystemExit(f'IndexNow HTTP {exc.code}. Check the key, host and quota before retrying.')

if __name__ == '__main__':
    main()
