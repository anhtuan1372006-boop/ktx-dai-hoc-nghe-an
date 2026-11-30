"""Publish the static bundle or only the public API address; never publish runtime secrets."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import time
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = b'api-endpoint.json'


def git(*args, data=None):
    env = os.environ | {'GIT_TERMINAL_PROMPT': '0', 'GCM_INTERACTIVE': 'Never'}
    return subprocess.run(['git', *args], cwd=ROOT, input=data, capture_output=True, check=True,
                          timeout=90, env=env, creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0).stdout


def entries(tree):
    return {row.split(b'\t', 1)[1]: row for row in git('ls-tree', '-z', tree).split(b'\0') if row}


def publish(api_url=None, site=False):
    if api_url:
        parsed = urlsplit(api_url)
        if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.path not in ('', '/'):
            raise ValueError('An HTTPS API origin is required')
        api_url = api_url.rstrip('/')
    for attempt in range(3):
        git('fetch', 'origin', 'gh-pages')
        parent = git('rev-parse', 'origin/gh-pages').decode().strip()
        previous = entries(parent)
        tree_entries = entries('HEAD:ktx-dist') if site else dict(previous)
        if not site and not api_url:
            raise ValueError('Select a site bundle or an API URL')
        if api_url:
            payload = json.dumps({'apiUrl': api_url}, separators=(',', ':')).encode()
            oid = git('hash-object', '-w', '--stdin', data=payload).strip()
            tree_entries[ENDPOINT] = b'100644 blob ' + oid + b'\t' + ENDPOINT
        elif ENDPOINT in previous:
            # A routine UI release must retain the running service's latest address.
            tree_entries[ENDPOINT] = previous[ENDPOINT]
        empty = git('hash-object', '-w', '--stdin', data=b'').strip()
        tree_entries[b'.nojekyll'] = b'100644 blob ' + empty + b'\t.nojekyll'
        tree = git('mktree', '-z', data=b'\0'.join(tree_entries.values()) + b'\0').decode().strip()
        if tree == git('rev-parse', parent + '^{tree}').decode().strip():
            return parent
        commit = git('commit-tree', tree, '-p', parent, '-m',
                     'Publish SQL-connected KTX website' if site else 'Refresh shared KTX API endpoint').decode().strip()
        try:
            git('push', 'origin', commit + ':refs/heads/gh-pages')
            return commit
        except subprocess.CalledProcessError:
            if attempt == 2:
                raise
            time.sleep(1)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--api-url')
    parser.add_argument('--site', action='store_true')
    args = parser.parse_args()
    print(publish(args.api_url, args.site))
