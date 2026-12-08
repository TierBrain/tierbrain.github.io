# Coldest Answer phone rooms

Migration `20261208120000_secure_cold_rooms.sql` lets phones act as controllers in
**Coldest Answer** (`coldest-answer.html` on the TV, `coldest-play.html` on phones).
It adds an isolated `cold_private` schema and a narrow authenticated RPC API, modelled
on the secured Ten Lanterns and Ruffled Feathers rooms. No existing schema, table,
function, policy, cron job, Auth setting or legacy data is changed. Solo, pass-and-play
and team play need none of this and load no connection code.

Until the migration is applied, choosing "Phones as controllers" shows *Phone play is
not switched on for this site yet* and the other ways to play carry on as before.

## Identity and privilege boundary

The pinned, self-hosted Supabase SDK creates and verifies guest Auth sessions
(`getUser()`), stored under `tb_cold_auth_v1`. A publishable key alone cannot call the
API. Every function checks a trusted `auth.uid()` against an owned room (host) or an
active membership (player). Room codes and browser state are never proofs of ownership.

All six backing tables (`rooms`, `members`, `games`, `rounds`, `picks`, `requests`) have
RLS enabled and no client policies. PUBLIC, anon and authenticated have no schema,
table, sequence or helper access, with explicit revocations that defeat broad default
grants. Twelve public SECURITY DEFINER RPCs have an empty fixed search_path,
schema-qualified references, explicit PUBLIC/anon revocation and authenticated-only
EXECUTE.

Player calls accept no claimed member ID, score, name (except at join, 1–14 characters,
unique per room ignoring case), timestamp or result. The server issues member, game and
round UUIDs and canonical timestamps.

## What the server decides, and what the host is trusted with

The TV host remains the **trusted question author**: it sends each round's question,
4–8 options and one temperature (0–10) per option, with exactly one 0 (the right
answer) and one 10 (the coldest). The temperatures are stored privately and returned
only after the round has closed. Question banks are public; this does not stop a
dishonest host.

The server enforces the rules of a round:

- Only players in the game's roster pick, once each, while the round is open. A pick
  never changes; an identical replay returns the original state.
- Until the round closes nobody, the host included, sees any choice or temperature:
  only which players have picked.
- A round closes when every player still in the room has picked, when its window
  (5–180 seconds, chosen by the host) runs out, or when the host ends it early.
  Expired windows are applied by a deterministic `settle()` on the next read or
  action, from the server clock only, so any caller may trigger it without gain.
- Scores are derived from the picks ledger: a pick scores its option's temperature,
  shared with anyone who picked the same option and rounded up. The host can end a
  round but cannot pick for anyone or award points.

## Host requests

Host mutations (create, begin, open round, end round, phase) carry a request UUID,
payload hash and the room version. A lost acknowledgement is retried with the identical
request; changed payload reuse fails (22023); a stale version from another host window
fails with PT409. A roster player who has gone produces PT412 at the start of a game.

## Bounds

Rooms expire for access after 12 hours. A guest may host 5 unexpired rooms; a room allows
30 active and 300 historical members, 50 games, 500 rounds per game and 20,000 recorded
host operations. These are access and budget bounds, not retention deletion: no cron job
or data deletion is introduced. Add `cold_private` to future application backups.

## Verification

- `tests/check_cold_access.py` — 60 checks against a disposable PostgreSQL: privileges,
  identity, every round rule, simultaneous last picks, the shared-points arithmetic,
  replays, leaving, untouched legacy objects, and rollback. Runs in the pinned cached
  Docker image like the other room checks, or with `--local-pgbin` (non-root).
- `tests/cold_phone_checks.py --local-pgbin …` — a TV page and three phones in real
  browsers against the same SQL through a local stand-in for the HTTP layer: joining,
  ten rounds with shared and missing picks, the host revealing early, and final places.

These use a driver-set `auth.uid()`; real JWT/PostgREST/mobile checks remain part of
rollout, as for the other room types.

## Rollback

`supabase/rollback/secure_cold_rooms.sql` removes all client execution and keeps every
record. The other ways to play are unaffected.
