#!/usr/bin/env python3
"""End-to-end Coldest Answer phone play: one TV page and three phones, in real browsers,
against the real cold_private SQL in a throwaway local PostgreSQL.

A small local bridge stands in for Supabase's HTTP layer: it serves the site, swaps
vendor/supabase.js for a stub whose rpc() posts here, and runs each call as the
`authenticated` role with that browser's synthetic guest ID as auth.uid(). Nothing
leaves the machine; real GoTrue/PostgREST remain separate checks.

Usage (as a non-root user): python3 tests/cold_phone_checks.py --local-pgbin /usr/lib/postgresql/16/bin
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import re
import socketserver
import threading

from check_ruffled_access import Database, literal
from check_cold_access import FIXTURE, MIGRATION
from ruffled_phone_checks import STUB

ROOT = Path(__file__).resolve().parents[1]


def serve(db: Database):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if self.path.split('?')[0] == '/vendor/supabase.js':
                body = STUB.encode()
                self.send_response(200); self.send_header('content-type', 'text/javascript'); self.send_header('content-length', str(len(body))); self.end_headers(); self.wfile.write(body)
                return
            super().do_GET()

        def do_POST(self):
            m = re.fullmatch(r'/rpc/(cold_[a-z_]+)', self.path)
            actor = self.headers.get('x-actor', '')
            args = json.loads(self.rfile.read(int(self.headers['content-length'])) or b'{}')
            if not m or not re.fullmatch(r'[0-9a-f-]{36}', actor):
                return self.reply(400, {'message': 'bad request'})
            parts = []
            for k, v in args.items():
                if not re.fullmatch(r'p_[a-z_]+', k):
                    return self.reply(400, {'message': 'bad argument'})
                if v is None:
                    val = 'NULL'
                elif isinstance(v, bool):
                    val = 'true' if v else 'false'
                elif isinstance(v, int):
                    val = str(v)
                elif isinstance(v, (dict, list)):
                    val = literal(json.dumps(v)) + '::jsonb'
                else:
                    val = literal(str(v))
                parts.append('%s => %s' % (k, val))
            sql = ("BEGIN; SET LOCAL ROLE authenticated; SET LOCAL request.jwt.claim.sub=" + literal(actor) + ";\n\\set VERBOSITY verbose\n"
                   "SELECT public.%s(%s);\nCOMMIT;" % (m.group(1), ', '.join(parts)))
            result = db.run(sql)
            if result.returncode:
                hit = re.search(r'ERROR:\s+([0-9A-Z]{5}):\s+(.*)', result.stderr)
                return self.reply(400, {'code': hit.group(1) if hit else '', 'message': hit.group(2) if hit else result.stderr})
            out = result.stdout.strip()
            self.reply(200, json.loads(out) if out else None)

        def reply(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status); self.send_header('content-type', 'application/json'); self.send_header('content-length', str(len(data))); self.end_headers(); self.wfile.write(data)

    class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
    server = Server(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def run(pgbin, shots=None):
    from playwright.sync_api import sync_playwright
    results = []

    def ok(label, cond=True, **info):
        if not cond:
            raise AssertionError(label + ' ' + json.dumps(info, default=str))
        results.append(label); print(label + ': passed', flush=True)

    with Database(pgbin) as db:
        db.sql(FIXTURE.read_text()); db.sql(MIGRATION.read_text(), single=True)
        server = serve(db)
        base = 'http://127.0.0.1:%d' % server.server_address[1]
        with sync_playwright() as p:
            executable = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
            browser = p.chromium.launch(**({'executable_path': executable} if executable else {}))
            errors = []

            def page(w, h, mobile=False):
                ctx = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
                pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
                return pg

            def snap(pg, name):
                if shots:
                    pg.screenshot(path=shots + '/' + name + '.jpg', type='jpeg', quality=85)

            tv = page(1600, 900)
            tv.goto(base + '/coldest-answer.html')
            tv.click('[data-who="phones"]'); tv.click('[data-mode="1"]')
            tv.wait_for_function("/^[A-Z2-9]{5}$/.test(document.getElementById('roomCode').textContent.trim())", timeout=15000)
            code = tv.text_content('#roomCode').strip()
            link = tv.get_attribute('#joinUrl', 'href')
            ok('the TV opens a room with a code and join link', bool(re.fullmatch(r'[A-Z2-9]{5}', code)) and link.endswith('/coldest-play.html?c=' + code))
            ok('Begin waits for two players', tv.is_disabled('#beginBtn'))
            names = ['Grandad', 'Amelia', 'Tom']
            phones = []
            for n in names:
                ph = page(390, 844, mobile=True)
                ph.goto(link)
                ok('the phone page fills in the code from the link (' + n + ')', ph.input_value('#code') == code)
                ph.fill('#name', n); ph.click('#joinBtn')
                ph.wait_for_selector('#vWait:not([hidden])')
                phones.append(ph)
            ok('each phone says it is in', all('in!' in ph.text_content('#waitHead') for ph in phones))
            dup = page(390, 844, mobile=True); dup.goto(link); dup.fill('#name', 'amelia'); dup.click('#joinBtn')
            dup.wait_for_function("document.getElementById('joinErr').textContent.length > 0")
            ok('a name already in the room is refused on the phone', 'taken' in dup.text_content('#joinErr'))
            dup.context.close()
            tv.wait_for_function("document.querySelectorAll('#netList span:not(.away)').length === 3", timeout=10000)
            ok('the TV lists the three players', tv.locator('#netList span').count() == 3 and not tv.is_disabled('#beginBtn'))
            snap(tv, 'cold-tv-lobby'); snap(phones[0], 'cold-phone-joined')
            tv.click('#beginBtn')
            tv.wait_for_selector('#play:not([hidden]) #netBar:not([hidden])', timeout=8000)
            ok('the game starts with the phones as its players', tv.evaluate('ColdGame.state().party.map(p => p.name)') == names)
            total = {n: 0 for n in names}
            for q in range(10):
                for ph in phones:
                    ph.wait_for_selector('#vRound:not([hidden]) #opts .opt', timeout=8000)
                if q == 0:
                    ok('every phone shows the TV question', all(ph.text_content('#q') == tv.text_content('#q') for ph in phones))
                    tv.wait_for_function("document.getElementById('netCount').textContent.startsWith('0 of 3')")
                    snap(tv, 'cold-tv-question'); snap(phones[1], 'cold-phone-question')
                choices = [q % 4, q % 4 if q % 3 == 0 else (q + 1) % 4, (q + 2) % 4]
                pickers = phones if q != 4 else phones[:2]
                for ph, k in zip(pickers, choices):
                    ph.locator('#opts .opt').nth(k).click(); ph.click('#lockBtn')
                    ph.wait_for_function("document.getElementById('status').textContent.startsWith('Locked in') || !document.getElementById('vResult').hidden", timeout=6000)
                if q == 0:
                    ok('a locked-in phone can no longer change its pick', phones[0].is_disabled('#opts .opt >> nth=1'))
                if q == 4:
                    tv.wait_for_function("document.getElementById('netCount').textContent.startsWith('2 of 3')", timeout=6000)
                    tv.click('#netReveal')
                tv.wait_for_selector('#nextBtn:not([hidden])', timeout=10000)
                st = tv.evaluate('(() => { const R = ColdGame.state(); return { opts: R.list[R.i].opts.map(o => o.c), scores: R.party.map(p => p.score) }; })()')
                for i, (n, k) in enumerate(zip(names, choices)):
                    if q == 4 and i == 2:
                        continue
                    same = sum(1 for j, kk in enumerate(choices) if kk == k and not (q == 4 and j == 2))
                    total[n] += -(-st['opts'][k] // same)
                ok('round %d: the TV scores match the shared-points rule' % (q + 1), st['scores'] == [total[n] for n in names], got=st['scores'], want=total)
                for ph in pickers:
                    ph.wait_for_selector('#vResult:not([hidden])', timeout=6000)
                if q == 0:
                    snap(tv, 'cold-tv-reveal'); snap(phones[0], 'cold-phone-result')
                    ok('each phone shows its own result and total', all(('Your total: %d point%s' % (total[n], '' if total[n] == 1 else 's')) in ph.text_content('#vResult') for ph, n in zip(phones, names)))
                if q == 4:
                    ok('a phone that did not pick is told so', 'No pick' in phones[2].text_content('#vResult'))
                tv.click('#nextBtn')
            tv.wait_for_selector('#end:not([hidden])', timeout=10000)
            ranks = tv.locator('#rank > div b').all_inner_texts()
            ok('the final standings use the server scores', sorted(map(int, ranks), reverse=True) == sorted(total.values(), reverse=True))
            for ph in phones:
                ph.wait_for_function("/win|came|Game over/.test(document.getElementById('waitHead').textContent)", timeout=8000)
            ok('every phone shows its finishing place')
            snap(tv, 'cold-tv-end'); snap(phones[0], 'cold-phone-end')
            ok('no page errors', not errors, errors=errors)
            browser.close()
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--local-pgbin', help='use local PostgreSQL server binaries instead of Docker')
    parser.add_argument('--shots', help='folder for screenshots')
    args = parser.parse_args()
    print('%d phone checks passed' % len(run(args.local_pgbin, args.shots)))


if __name__ == '__main__':
    main()
