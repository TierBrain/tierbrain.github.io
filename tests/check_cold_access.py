#!/usr/bin/env python3
"""Disposable PostgreSQL acceptance for Coldest Answer phone rooms.

No live project or HTTP is contacted. Like the other room checks, a driver-set
auth.uid() subject stands in for verified guest sessions. Windows are moved by
editing stored timestamps. Real JWT/PostgREST and phone browser checks remain separate.

Runs in the pinned, cached Docker image like the other room checks, or against
local PostgreSQL server binaries with --local-pgbin (run as a non-root user).
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
from uuid import uuid4

from check_show_access import LEGACY_AUDIT_SQL, literal
from check_ruffled_access import Database, RpcError

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / 'tests/fixtures/show_auth_baseline.sql'
MIGRATION = ROOT / 'supabase/migrations/20261208120000_secure_cold_rooms.sql'
ROLLBACK = ROOT / 'supabase/rollback/secure_cold_rooms.sql'
TABLES = ('rooms', 'members', 'games', 'rounds', 'picks', 'requests')
RPCS = ('cold_create_room', 'cold_host_state', 'cold_begin_game', 'cold_open_round', 'cold_end_round', 'cold_set_phase',
        'cold_preview', 'cold_join', 'cold_my_membership', 'cold_leave', 'cold_player_state', 'cold_pick')
Q = {'q': 'What is the capital of Australia?', 'opts': ['Canberra', 'Melbourne', 'Sydney', 'Wellington'], 'chills': [0, 2, 3, 10]}


def run_checks(report_path: str, pgbin: str | None) -> dict:
    actors = {a: str(uuid4()) for a in ('H', 'P1', 'P2', 'P3', 'P4', 'X')}
    report = {'tests': [], 'limits': ['Driver-set auth.uid() subject; no GoTrue JWT validation',
                                      'Windows moved by editing timestamps']}
    with Database(pgbin) as db:
        def context(actor, statement, role='authenticated'):
            subject = actors[actor] if actor else ''
            return ('BEGIN; SET LOCAL ROLE ' + role + '; SET LOCAL request.jwt.claim.sub=' + literal(subject) + ';\n'
                    + statement + '\nCOMMIT;')

        def value(v):
            if v is None:
                return 'NULL'
            if isinstance(v, bool):
                return 'true' if v else 'false'
            if isinstance(v, int):
                return str(v)
            if isinstance(v, (dict, list)):
                return literal(json.dumps(v)) + '::jsonb'
            return literal(str(v))

        def call(actor, function, role='authenticated', **args):
            parts = ', '.join('p_%s => %s' % (k, value(v)) for k, v in args.items())
            result = db.run(context(actor, "\\set VERBOSITY verbose\nSELECT public.%s(%s);" % (function, parts), role))
            if result.returncode:
                text = result.stderr
                state = text.split('ERROR:', 1)[1].strip().split(':', 1)[0].strip() if 'ERROR:' in text else '?'
                raise RpcError(state, text)
            out = result.stdout.strip()
            return json.loads(out) if out else None

        def record(label, condition=True, **details):
            if not condition:
                raise AssertionError(label + ' ' + json.dumps(details, default=str))
            report['tests'].append({'name': label, 'passed': True, **details})
            print(label + ': passed', flush=True)

        def rows():
            return db.sql("SELECT " + " || ".join("(SELECT count(*)::text FROM cold_private.%s)||','" % t for t in TABLES) + ";")

        def denied(label, state, actor, function, role='authenticated', contains=None, **args):
            before = rows()
            try:
                call(actor, function, role, **args)
            except RpcError as error:
                ok = error.state == state and (contains is None or contains in error.text)
                record(label, ok and rows() == before, sqlstate=error.state)
                return
            raise AssertionError(label + ': expected ' + state)

        def shift(round_id, seconds):
            s = 'make_interval(secs=>%d)' % seconds
            db.sql("UPDATE cold_private.rounds SET open_at=open_at-%s,deadline=deadline-%s WHERE id=%s;" % (s, s, literal(round_id)))

        paths = [FIXTURE, MIGRATION, ROLLBACK]
        report['input_sha256'] = {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
        db.sql(FIXTURE.read_text())
        legacy_before = json.loads(db.sql(LEGACY_AUDIT_SQL))
        db.sql(MIGRATION.read_text(), single=True)
        record('migration applies atomically')
        dup = db.run(MIGRATION.read_text(), single=True)
        record('re-applying is refused by the preflight', dup.returncode != 0 and 'already exist' in dup.stderr)

        # ---------- privileges ----------
        facts = json.loads(db.sql("""SELECT json_build_object(
 'rls',(SELECT bool_and(c.relrowsecurity) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='cold_private' AND c.relkind='r'),
 'tables',(SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='cold_private' AND c.relkind='r'),
 'client_table_grants',(SELECT count(*) FROM information_schema.role_table_grants WHERE table_schema='cold_private' AND grantee IN ('PUBLIC','anon','authenticated')),
 'schema_usage',(SELECT bool_or(has_schema_privilege(r,'cold_private','USAGE')) FROM unnest(ARRAY['anon','authenticated']) r),
 'private_exec',(SELECT bool_or(has_function_privilege(r,p.oid,'EXECUTE')) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace, unnest(ARRAY['anon','authenticated']) r WHERE n.nspname='cold_private'),
 'api',(SELECT json_agg(json_build_object('name',p.proname,'definer',p.prosecdef,'path',p.proconfig,
   'anon',has_function_privilege('anon',p.oid,'EXECUTE'),'auth',has_function_privilege('authenticated',p.oid,'EXECUTE'))) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'cold\\_%' ESCAPE '\\'));"""))
        record('six private tables, all with row security and no client grants',
               facts['rls'] and facts['tables'] == 6 and facts['client_table_grants'] == 0 and not facts['schema_usage'] and not facts['private_exec'])
        api = {f['name']: f for f in facts['api']}
        record('twelve API functions: definer, empty search path, signed-in guests only',
               sorted(api) == sorted(RPCS) and all(f['definer'] and f['path'] == ['search_path=""'] and f['auth'] and not f['anon'] for f in api.values()))
        denied('anon cannot call the API', '42501', 'H', 'cold_preview', role='anon', code='ABCDE')
        denied('a missing session is refused', '42501', None, 'cold_preview', code='ABCDE')
        direct = db.run(context('H', 'SELECT * FROM cold_private.rooms;'))
        record('guests cannot read private tables directly', direct.returncode != 0 and 'permission denied' in direct.stderr)

        # ---------- rooms and joining ----------
        req = str(uuid4())
        room = call('H', 'cold_create_room', request_id=req)
        code = room['code']
        record('host creates a room with a five-character code', len(code) == 5 and room['phase'] == 'lobby' and room['version'] == 0)
        record('an identical create retry returns the same room', call('H', 'cold_create_room', request_id=req)['code'] == code)
        record('preview shows only code and phase', call('X', 'cold_preview', code=code.lower()) == {'code': code, 'phase': 'lobby'})
        denied('only the host can read the host view', '42501', 'P1', 'cold_host_state', code=code)
        members = {}
        for actor, name in (('P1', 'Grandad'), ('P2', 'Amelia'), ('P3', 'Tom'), ('P4', 'Ruth')):
            members[actor] = call(actor, 'cold_join', code=code, name='  ' + name + '  ')['id']
        record('players join and the server issues their IDs', len(set(members.values())) == 4)
        record('joining twice returns the same membership', call('P1', 'cold_join', code=code, name='Grandad')['id'] == members['P1'])
        denied('a name already in the room is refused, ignoring case', '23505', 'X', 'cold_join', code=code, name='AMELIA')
        denied('names longer than 14 characters are refused', '22023', 'X', 'cold_join', code=code, name='A' * 15)
        denied('an unknown code is refused', '42501', 'X', 'cold_join', code='ZZZZZ', name='Zed')
        denied('a non-member cannot read the game', '42501', 'X', 'cold_player_state', code=code)

        # ---------- a game ----------
        version = room['version']
        denied('a game needs at least two players', '22023', 'H', 'cold_begin_game', code=code, config={'roster': [members['P1']]}, expected_version=version, request_id=str(uuid4()))
        denied('a stale host version is refused', 'PT409', 'H', 'cold_begin_game', code=code, config={'roster': [members['P1'], members['P2']]}, expected_version=version + 5, request_id=str(uuid4()))
        denied('players cannot start the game', '42501', 'P1', 'cold_begin_game', code=code, config={'roster': [members['P1'], members['P2']]}, expected_version=version, request_id=str(uuid4()))
        roster = [members['P1'], members['P2'], members['P3']]
        s = call('H', 'cold_begin_game', code=code, config={'roster': roster}, expected_version=version, request_id=str(uuid4()))
        version, game_id = s['version'], s['game_id']
        record('the host begins a game with three players', s['phase'] == 'play' and [m['id'] for m in s['game']['roster']] == roster
               and all(m['score'] == 0 for m in s['game']['roster']))

        def open_round(spec, state='22023'):
            nonlocal version
            before = rows()
            try:
                st = call('H', 'cold_open_round', code=code, game_id=game_id, round=spec, expected_version=version, request_id=str(uuid4()))
            except RpcError as error:
                return error.state, rows() == before
            version = st['version']
            return st, None

        def bad(label, spec, state='22023'):
            out, unchanged = open_round(spec)
            record(label, out == state and unchanged)

        bad('three options are refused', {'q': 'x', 'opts': ['a', 'b', 'c'], 'chills': [0, 5, 10]})
        bad('nine options are refused', {'q': 'x', 'opts': list('abcdefghi'), 'chills': [0, 1, 2, 3, 4, 5, 6, 7, 10]})
        bad('every option needs a temperature', {'q': 'x', 'opts': ['a', 'b', 'c', 'd'], 'chills': [0, 5, 10]})
        bad('a round with no right answer is refused', {'q': 'x', 'opts': ['a', 'b', 'c', 'd'], 'chills': [1, 5, 9, 10]})
        bad('a round with two coldest answers is refused', {'q': 'x', 'opts': ['a', 'b', 'c', 'd'], 'chills': [0, 10, 5, 10]})
        bad('temperatures above 10 are refused', {'q': 'x', 'opts': ['a', 'b', 'c', 'd'], 'chills': [0, 11, 5, 10]})
        bad('unknown fields are refused', dict(Q, correct=0))
        bad('a window shorter than five seconds is refused', dict(Q, window_ms=1000))
        st, _ = open_round(dict(Q, window_ms=30000))
        rid = st['round']['id']
        record('a round opens with no temperatures or picks visible', st['round']['chills'] is None and st['round']['picks'] is None
               and st['round']['picked'] == [] and not st['round']['closed'])
        out, unchanged = open_round(Q)
        record('a second round cannot open while one is running', out == '42501' and unchanged)

        p1 = call('P1', 'cold_pick', code=code, round_id=rid, choice=3)
        record('a player picks and sees their own pick only', p1['round']['mine'] == 3 and p1['round']['chills'] is None and p1['round']['picks'] is None)
        p2 = call('P2', 'cold_player_state', code=code)
        record('another player sees that someone picked, not what', p2['round']['mine'] is None and p2['round']['picked'] == [members['P1']])
        h = call('H', 'cold_host_state', code=code)
        record('the host sees who has picked, not what', h['round']['picked'] == [members['P1']] and h['round']['picks'] is None and h['round']['chills'] is None)
        denied('a pick cannot be changed', '22023', 'P1', 'cold_pick', code=code, round_id=rid, choice=0)
        record('an identical repeat pick is accepted without change', call('P1', 'cold_pick', code=code, round_id=rid, choice=3)['round']['mine'] == 3)
        denied('an option that does not exist is refused', '22023', 'P2', 'cold_pick', code=code, round_id=rid, choice=4)
        denied('a member outside the game cannot pick', '42501', 'P4', 'cold_pick', code=code, round_id=rid, choice=1)
        denied('a stranger cannot pick', '42501', 'X', 'cold_pick', code=code, round_id=rid, choice=1)
        call('P2', 'cold_pick', code=code, round_id=rid, choice=3)
        s3 = call('P3', 'cold_pick', code=code, round_id=rid, choice=0)
        r = s3['round']
        pts = {p['member']: p['points'] for p in r['picks']}
        record('the round closes once everyone has picked', r['closed'] and r['reason'] == 'all' and r['chills'] == [0, 2, 3, 10])
        record('a shared answer splits its points, rounded up', pts == {members['P1']: 5, members['P2']: 5, members['P3']: 0})
        scores = {m['id']: m['score'] for m in s3['game']['roster']}
        record('scores come from the server ledger', scores == {members['P1']: 5, members['P2']: 5, members['P3']: 0})
        denied('a closed round takes no more picks', '42501', 'P4', 'cold_pick', code=code, round_id=rid, choice=1)

        st, _ = open_round({'q': 'Odd split', 'opts': ['a', 'b', 'c', 'd', 'e'], 'chills': [0, 7, 3, 10, 5], 'window_ms': 20000})
        rid = st['round']['id']
        call('P1', 'cold_pick', code=code, round_id=rid, choice=1)
        call('P2', 'cold_pick', code=code, round_id=rid, choice=1)
        shift(rid, 25)
        denied('a pick after the window is refused', '42501', 'P3', 'cold_pick', code=code, round_id=rid, choice=3)
        h = call('H', 'cold_host_state', code=code)
        r = h['round']
        record('an expired window closes the round on the next read', r['closed'] and r['reason'] == 'time')
        record('7 shared by two rounds up to 4 each; no pick scores nothing',
               {p['member']: p['points'] for p in r['picks']} == {members['P1']: 4, members['P2']: 4}
               and {m['id']: m['score'] for m in h['game']['roster']} == {members['P1']: 9, members['P2']: 9, members['P3']: 0})

        # two picks at the same moment for the last open slots: both count, the round closes once
        st, _ = open_round(dict(Q, window_ms=30000))
        rid = st['round']['id']
        call('P1', 'cold_pick', code=code, round_id=rid, choice=1)
        with ThreadPoolExecutor(2) as pool:
            done = list(pool.map(lambda a: db.run(context(a[0], "SELECT public.cold_pick(%s,%s,%d);" % (literal(code), literal(rid), a[1]))), [('P2', 3), ('P3', 3)]))
        record('simultaneous last picks both count', all(d.returncode == 0 for d in done)
               and db.sql("SELECT count(*) FROM cold_private.picks WHERE round_id=" + literal(rid) + ';') == '3')
        h = call('H', 'cold_host_state', code=code)
        record('and the round closes with the coldest answer shared', h['round']['closed'] and sorted(p['points'] for p in h['round']['picks']) == [2, 5, 5])

        # the host can close a round early, but cannot score it
        st, _ = open_round(dict(Q))
        rid = st['round']['id']
        call('P1', 'cold_pick', code=code, round_id=rid, choice=3)
        denied('players cannot end a round', '42501', 'P1', 'cold_end_round', code=code, round_id=rid, expected_version=version, request_id=str(uuid4()))
        s = call('H', 'cold_end_round', code=code, round_id=rid, expected_version=version, request_id=str(uuid4()))
        version = s['version']
        record('the host can end a round early; only real picks score', s['round']['reason'] == 'host'
               and s['round']['picks'] == [{'member': members['P1'], 'choice': 3, 'points': 10}])

        # a player who leaves no longer holds a round open
        st, _ = open_round(dict(Q))
        rid = st['round']['id']
        call('P3', 'cold_leave', code=code)
        call('P1', 'cold_pick', code=code, round_id=rid, choice=2)
        s = call('P2', 'cold_pick', code=code, round_id=rid, choice=1)
        record('a departed player does not hold the round open', s['round']['closed'] and s['round']['reason'] == 'all')
        record('a player who leaves loses access', call('P3', 'cold_my_membership', code=code) is None)
        denied('and cannot read the game', '42501', 'P3', 'cold_player_state', code=code)
        s = call('H', 'cold_set_phase', code=code, phase='final', expected_version=version, request_id=str(uuid4()))
        version = s['version']
        record('the host can finish the game', s['phase'] == 'final' and s['game']['finished'])
        out, unchanged = open_round(dict(Q))
        record('a finished game takes no more rounds', out == '42501' and unchanged)
        record('the departed player still appears in the final roster', any(m['id'] == members['P3'] and not m['active'] for m in s['game']['roster']))
        s = call('H', 'cold_set_phase', code=code, phase='lobby', expected_version=version, request_id=str(uuid4()))
        version = s['version']
        s = call('H', 'cold_begin_game', code=code, config={'roster': [members['P1'], members['P2']]}, expected_version=version, request_id=str(uuid4()))
        record('a new game in the same room starts from zero', s['game_id'] != game_id and all(m['score'] == 0 for m in s['game']['roster']))

        # ---------- untouched neighbours and rollback ----------
        record('legacy tables, policies and cleanup are unchanged', json.loads(db.sql(LEGACY_AUDIT_SQL)) == legacy_before)
        counts = rows()
        db.sql(ROLLBACK.read_text(), single=True)
        try:
            call('P1', 'cold_player_state', code=code)
            raise AssertionError('rollback left the API callable')
        except RpcError as error:
            record('rollback removes access', error.state == '42501')
        record('rollback keeps every record', rows() == counts)
    Path(report_path).write_text(json.dumps(report, indent=1))
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', required=True)
    parser.add_argument('--local-pgbin', help='use local PostgreSQL server binaries instead of Docker')
    args = parser.parse_args()
    report = run_checks(args.report, args.local_pgbin)
    print('%d checks passed' % len(report['tests']))


if __name__ == '__main__':
    main()
