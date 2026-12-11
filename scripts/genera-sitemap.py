#!/usr/bin/env python3
"""Rigenera sitemap.xml dalle pagine HTML presenti nel repository.

Uso:
    python3 scripts/genera-sitemap.py
    python3 scripts/genera-sitemap.py --check

La data lastmod e la data dell'ultimo commit che ha toccato il file.
Se il file ha modifiche non committate, usa la data odierna (Europe/Rome):
dopo il commit il valore coincide con la data del commit.
L'ordine delle URL gia presenti non cambia; i nuovi file .html vengono aggiunti
in fondo in ordine alfabetico.
"""
from __future__ import annotations

import argparse
import html
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
SITEMAP = ROOT / 'sitemap.xml'
BASE = 'https://bendrex.it/'
TODAY = datetime.now(ZoneInfo('Europe/Rome')).date().isoformat()


def git(*args: str) -> str:
    return subprocess.check_output(
        ['git', *args], cwd=ROOT, text=True, stderr=subprocess.DEVNULL
    ).strip()


def file_for_url(url: str) -> str | None:
    path = urlparse(url).path
    if path in ('', '/'):
        return 'index.html'
    if path.endswith('/'):
        return None
    rel = path.lstrip('/')
    return rel if (ROOT / rel).is_file() else None


def url_for_file(name: str) -> str:
    if name == 'index.html':
        return BASE
    return BASE + name


def lastmod(name: str) -> str:
    # Un file modificato ma non ancora committato e "di oggi": dopo il commit
    # la stessa regola restituisce la data del commit.
    dirty = git('status', '--porcelain', '--', name)
    if dirty:
        return TODAY
    date = git('log', '-1', '--format=%ad', '--date=short', '--', name)
    return date or TODAY


def existing_order() -> list[str]:
    if not SITEMAP.is_file():
        return []
    raw = SITEMAP.read_text(encoding='utf-8')
    out = []
    for line in raw.splitlines():
        line = line.strip()
        if '<loc>' not in line or '</loc>' not in line:
            continue
        url = line.split('<loc>', 1)[1].split('</loc>', 1)[0].strip()
        name = file_for_url(url)
        if name and name not in out:
            out.append(name)
    return out


def build(order: list[str]) -> str:
    all_html = sorted(p.name for p in ROOT.glob('*.html') if p.is_file())
    ordered = [name for name in order if name in all_html]
    ordered += [name for name in all_html if name not in ordered]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for name in ordered:
        url = html.escape(url_for_file(name), quote=False)
        lines.append(
            f'  <url><loc>{url}</loc><lastmod>{lastmod(name)}</lastmod></url>'
        )
    lines.append('</urlset>')
    return '\n'.join(lines) + '\n'


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='non scrive; esce 1 se sitemap.xml non e aggiornata')
    args = parser.parse_args()

    output = build(existing_order())
    current = SITEMAP.read_text(encoding='utf-8') if SITEMAP.is_file() else ''
    if args.check:
        if output != current:
            print('sitemap.xml non aggiornata: esegui python3 scripts/genera-sitemap.py', file=sys.stderr)
            return 1
        print(f'sitemap.xml aggiornata: {output.count("<url>")} URL')
        return 0

    SITEMAP.write_text(output, encoding='utf-8')
    print(f'scritta sitemap.xml: {output.count("<url>")} URL')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
