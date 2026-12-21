"""Keep the owner's local API and temporary HTTPS tunnel alive while Windows is running.
The public endpoint address is the only file this service can publish to gh-pages.
"""
import argparse
import json
import logging
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import threading
import time
import urllib.request

from app import CONFIG_PATH, ROOT, RUNTIME, config, initialize

FLAGS = subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0
stop = threading.Event()


def healthy(port):
    try:
        with urllib.request.urlopen('http://127.0.0.1:' + str(port) + '/api/health', timeout=5) as response:
            return json.load(response).get('project') == 'ktx-nghe-an'
    except Exception:
        return False


def reachable(url):
    # Checks the public tunnel end to end, the way the website reaches the API.
    try:
        request = urllib.request.Request(url + '/api/health', headers={'User-Agent': 'ktx-service'})
        with urllib.request.urlopen(request, timeout=15) as response:
            return json.load(response).get('project') == 'ktx-nghe-an'
    except Exception:
        return False


# Quick tunnels expire on Cloudflare's side while cloudflared keeps retrying forever.
DEAD_TUNNEL = re.compile(r'Tunnel not found', re.I)
PUBLIC_CHECK_EVERY = 60
PUBLIC_FAILURES_LIMIT = 4


def write_config(url):
    cfg = config()
    cfg['public_api_url'] = url
    cfg['origins'] = [x for x in cfg['origins'] if not x.endswith('.trycloudflare.com')] + [url]
    temp = CONFIG_PATH.with_suffix('.tmp')
    temp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf8')
    os.replace(temp, CONFIG_PATH)
    (RUNTIME / 'DIA_CHI_INTERNET.txt').write_text(url + '\n', encoding='utf8')


def main(publish_address):
    RUNTIME.mkdir(exist_ok=True)
    # OS-held lock survives neither a crash nor shutdown; stale PID files never block restart.
    lock = open(RUNTIME / 'service.lock', 'a+b')
    if os.name == 'nt':
        import msvcrt
        lock.seek(0); lock.write(b'0'); lock.flush(); lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            if sys.stdout:
                print('KTX service is already running.', flush=True)
            return
    logging.basicConfig(filename=RUNTIME / 'service.log', level=logging.INFO,
                        format='%(asctime)s %(levelname)s %(message)s', encoding='utf8')
    (RUNTIME / 'service.pid').write_text(str(os.getpid()), encoding='ascii')
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: stop.set())
    cfg = config()
    # At Windows logon SQL Server Express can need minutes to start; wait instead of exiting.
    while not stop.is_set():
        try:
            initialize(cfg)
            break
        except Exception:
            logging.exception('SQL Server not ready yet; retrying in 15 s')
            stop.wait(15)
    binary = RUNTIME / 'cloudflared.exe'
    if not binary.exists():
        raise RuntimeError('Official cloudflared binary is missing')
    api = None
    tunnel = None
    try:
        while not stop.is_set():
            if not healthy(cfg['port']):
                if api is None or api.poll() is not None:
                    log = open(RUNTIME / 'api-service.log', 'ab', buffering=0)
                    api = subprocess.Popen([sys.executable, '-u', str(ROOT / 'server/app.py')],
                        cwd=ROOT, stdout=log, stderr=log, creationflags=FLAGS)
                    log.close()
                    (RUNTIME / 'api.pid').write_text(str(api.pid), encoding='ascii')
                for _ in range(30):
                    if healthy(cfg['port']) or stop.wait(1):
                        break
                if not healthy(cfg['port']):
                    logging.warning('Waiting for SQL/API to become available')
                    stop.wait(15)
                    continue
            url_ready = threading.Event()
            tunnel_dead = threading.Event()
            url_box = []
            tunnel = subprocess.Popen([str(binary), 'tunnel', '--url',
                'http://127.0.0.1:' + str(cfg['port']), '--no-autoupdate'], cwd=ROOT,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, creationflags=FLAGS)
            (RUNTIME / 'tunnel.pid').write_text(str(tunnel.pid), encoding='ascii')

            def read_tunnel(process, addresses, ready, dead):
                for raw in process.stdout:
                    line = raw.decode('utf8', 'replace').strip()
                    logging.info('tunnel: %s', line)
                    match = re.search(r'https://[a-z0-9-]+\.trycloudflare\.com', line)
                    if match and not addresses:
                        addresses.append(match.group()); ready.set()
                    if addresses and DEAD_TUNNEL.search(line):
                        dead.set()

            threading.Thread(target=read_tunnel, args=(tunnel, url_box, url_ready, tunnel_dead), daemon=True).start()
            for _ in range(60):
                if url_ready.wait(1) or stop.is_set() or tunnel.poll() is not None:
                    break
            if not url_box:
                tunnel.terminate()
                stop.wait(15)
                continue
            url = url_box[0]; write_config(url)
            logging.info('Shared HTTPS address ready: %s', url)
            if sys.stdout:
                print('KTX HTTPS: ' + url, flush=True)
            published = not publish_address
            next_public_check, public_failures = time.monotonic() + 90, 0
            while tunnel.poll() is None and not stop.is_set():
                if not healthy(cfg['port']):
                    break
                if tunnel_dead.is_set():
                    logging.warning('Cloudflare dropped tunnel %s; opening a new one', url)
                    break
                if time.monotonic() >= next_public_check:
                    next_public_check = time.monotonic() + PUBLIC_CHECK_EVERY
                    public_failures = 0 if reachable(url) else public_failures + 1
                    if public_failures >= PUBLIC_FAILURES_LIMIT:
                        logging.warning('Tunnel %s unreachable %d times; opening a new one', url, public_failures)
                        break
                if not published:
                    try:
                        # No source checkout mutation, force push, credentials file, or database content.
                        from tools_publish import publish_endpoint
                        commit = publish_endpoint(url)
                        logging.info('Endpoint published: %s', commit)
                        published = True
                    except Exception:
                        logging.exception('Could not refresh GitHub endpoint; will retry')
                stop.wait(15 if not published else 5)
            if tunnel.poll() is None:
                tunnel.terminate(); tunnel.wait(timeout=10)
            stop.wait(5)
    finally:
        for process in (tunnel, api):
            if process is not None and process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()
        lock.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--publish', action='store_true', help='Refresh only the public API address on gh-pages')
    try:
        main(parser.parse_args().publish)
    except Exception:
        # pythonw has no console: keep the reason in service.log.
        logging.exception('KTX service stopped')
        raise
