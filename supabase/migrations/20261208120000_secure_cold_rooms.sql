-- Coldest Answer phone rooms: every phone picks in secret, the TV reveals every pick at once.
-- The TV host remains the trusted question author: it sends each question's options and their
-- temperatures. The server keeps the temperatures and everyone's picks hidden until the round
-- closes, lets only the players in the game pick, once each, inside the window, and works out
-- every score itself: a pick scores its chill, shared (rounded up) with anyone who picked the same.
-- Apply atomically. Rollback: supabase/rollback/secure_cold_rooms.sql
SET LOCAL lock_timeout='3s';
DO $preflight$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_namespace WHERE nspname='cold_private') OR
 EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.proname LIKE 'cold\_%' ESCAPE '\') THEN
  RAISE EXCEPTION 'Coldest Answer objects already exist; review migration history';
 END IF;
END $preflight$;
CREATE SCHEMA cold_private;
REVOKE ALL ON SCHEMA cold_private FROM PUBLIC,anon,authenticated;

CREATE TABLE cold_private.rooms(
 id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
 code text UNIQUE NOT NULL CHECK(code ~ '^[A-Z2-9]{5}$'),
 host_user_id uuid NOT NULL,
 phase text NOT NULL DEFAULT 'lobby' CHECK(phase IN ('lobby','play','final')),
 game_id uuid,current_round_id uuid,version bigint NOT NULL DEFAULT 0 CHECK(version>=0),
 created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT(pg_catalog.clock_timestamp()+interval '12 hours')
);
CREATE INDEX rooms_owner_expiry ON cold_private.rooms(host_user_id,expires_at);
CREATE TABLE cold_private.members(
 id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
 room_id uuid NOT NULL REFERENCES cold_private.rooms(id),user_id uuid NOT NULL,
 name text NOT NULL CHECK(pg_catalog.char_length(name) BETWEEN 1 AND 14),
 joined_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
 last_seen timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),left_at timestamptz
);
CREATE UNIQUE INDEX members_one_identity ON cold_private.members(room_id,user_id) WHERE left_at IS NULL;
CREATE UNIQUE INDEX members_one_name ON cold_private.members(room_id,pg_catalog.lower(name)) WHERE left_at IS NULL;
CREATE INDEX members_roster ON cold_private.members(room_id,joined_at,id);
CREATE TABLE cold_private.games(
 id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
 room_id uuid NOT NULL REFERENCES cold_private.rooms(id),
 roster uuid[] NOT NULL CHECK(pg_catalog.cardinality(roster) BETWEEN 2 AND 10),
 created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),finished_at timestamptz
);
CREATE INDEX games_room ON cold_private.games(room_id,created_at,id);
ALTER TABLE cold_private.rooms ADD CONSTRAINT rooms_game_fk FOREIGN KEY(game_id) REFERENCES cold_private.games(id);
-- chills: one temperature per option, 0 (the right answer) to 10 (the coldest), exactly one of each end.
CREATE TABLE cold_private.rounds(
 id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
 room_id uuid NOT NULL REFERENCES cold_private.rooms(id),game_id uuid NOT NULL REFERENCES cold_private.games(id),
 ordinal integer NOT NULL CHECK(ordinal BETWEEN 1 AND 500),
 q_text text NOT NULL CHECK(pg_catalog.char_length(q_text) BETWEEN 1 AND 1000),opts jsonb NOT NULL,
 chills integer[] NOT NULL CHECK(pg_catalog.cardinality(chills) BETWEEN 4 AND 8),
 open_at timestamptz NOT NULL,deadline timestamptz,
 created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),closed_at timestamptz,
 reason text CHECK(reason IN ('all','time','host')),
 CHECK((closed_at IS NULL)=(reason IS NULL)),
 UNIQUE(game_id,ordinal)
);
CREATE INDEX rounds_room ON cold_private.rounds(room_id,game_id,ordinal);
ALTER TABLE cold_private.rooms ADD CONSTRAINT rooms_round_fk FOREIGN KEY(current_round_id) REFERENCES cold_private.rounds(id);
CREATE TABLE cold_private.picks(
 id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),round_id uuid NOT NULL REFERENCES cold_private.rounds(id),
 member_id uuid NOT NULL REFERENCES cold_private.members(id),choice integer NOT NULL CHECK(choice BETWEEN 0 AND 7),
 created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),UNIQUE(round_id,member_id)
);
CREATE TABLE cold_private.requests(
 user_id uuid NOT NULL,request_id uuid NOT NULL,operation text NOT NULL,
 room_id uuid NOT NULL REFERENCES cold_private.rooms(id),payload_hash bytea NOT NULL CHECK(pg_catalog.octet_length(payload_hash)=32),
 response jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),PRIMARY KEY(user_id,request_id)
);
CREATE INDEX requests_budget ON cold_private.requests(room_id);
DO $private$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['rooms','members','games','rounds','picks','requests'] LOOP
  EXECUTE pg_catalog.format('ALTER TABLE cold_private.%I ENABLE ROW LEVEL SECURITY',t);
 END LOOP;
END $private$;
REVOKE ALL ON ALL TABLES IN SCHEMA cold_private FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA cold_private FROM PUBLIC,anon,authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA cold_private REVOKE ALL ON TABLES FROM PUBLIC,anon,authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA cold_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- ---------- helpers ----------
CREATE FUNCTION cold_private.uid() RETURNS uuid LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE u uuid:=auth.uid();
BEGIN IF u IS NULL THEN RAISE EXCEPTION 'Verified guest session required' USING ERRCODE='42501'; END IF; RETURN u; END $$;
CREATE FUNCTION cold_private.ms(t timestamptz) RETURNS bigint LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT CASE WHEN t IS NULL THEN NULL ELSE pg_catalog.floor(pg_catalog.date_part('epoch',t)*1000)::bigint END $$;
CREATE FUNCTION cold_private.room_for(p_code text,p_host boolean,p_lock boolean DEFAULT false)
RETURNS cold_private.rooms LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r cold_private.rooms;u uuid:=cold_private.uid();
BEGIN
 IF p_lock THEN SELECT * INTO r FROM cold_private.rooms WHERE code=pg_catalog.upper(pg_catalog.btrim(p_code)) FOR UPDATE;
 ELSE SELECT * INTO r FROM cold_private.rooms WHERE code=pg_catalog.upper(pg_catalog.btrim(p_code)); END IF;
 IF r.id IS NULL OR r.expires_at<=pg_catalog.clock_timestamp() OR (p_host AND r.host_user_id<>u) THEN RAISE EXCEPTION 'Room unavailable' USING ERRCODE='42501'; END IF;
 RETURN r;
END $$;
CREATE FUNCTION cold_private.member_for(p_room_id uuid) RETURNS cold_private.members LANGUAGE plpgsql SET search_path='' AS $$
DECLARE m cold_private.members;
BEGIN
 SELECT * INTO m FROM cold_private.members WHERE room_id=p_room_id AND user_id=cold_private.uid() AND left_at IS NULL;
 IF m.id IS NULL THEN RAISE EXCEPTION 'Active room membership required' USING ERRCODE='42501'; END IF;RETURN m;
END $$;
CREATE FUNCTION cold_private.live(p_id uuid,p_room_id uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM cold_private.members WHERE id=p_id AND room_id=p_room_id AND left_at IS NULL AND last_seen>pg_catalog.clock_timestamp()-interval '40 seconds') $$;
CREATE FUNCTION cold_private.member_json(m cold_private.members) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT pg_catalog.jsonb_build_object('id',m.id,'name',m.name,'active',m.left_at IS NULL,
  'seen',m.left_at IS NULL AND m.last_seen>pg_catalog.clock_timestamp()-interval '40 seconds') $$;
-- Points for every pick in a closed round: its chill, shared with anyone who picked the same option, rounded up.
CREATE FUNCTION cold_private.scored(p_round_id uuid) RETURNS TABLE(member_id uuid,choice integer,points integer) LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT k.member_id,k.choice,
  ((r.chills[k.choice+1]+pg_catalog.count(*) OVER (PARTITION BY k.choice)-1)/pg_catalog.count(*) OVER (PARTITION BY k.choice))::integer
 FROM cold_private.picks k JOIN cold_private.rounds r ON r.id=k.round_id
 WHERE k.round_id=p_round_id AND r.closed_at IS NOT NULL $$;
CREATE FUNCTION cold_private.close(p cold_private.rounds,p_reason text) RETURNS cold_private.rounds LANGUAGE plpgsql SET search_path='' AS $$
DECLARE out cold_private.rounds;
BEGIN UPDATE cold_private.rounds SET closed_at=pg_catalog.clock_timestamp(),reason=p_reason WHERE id=p.id RETURNING * INTO out;RETURN out;END $$;
-- Close a round whose window has passed, or once every player still in the room has picked.
-- Deterministic from the server clock and the stored picks, so any caller may trigger it without gain.
CREATE FUNCTION cold_private.settle(p_round_id uuid) RETURNS cold_private.rounds LANGUAGE plpgsql SET search_path='' AS $$
DECLARE p cold_private.rounds;g cold_private.games;stamp timestamptz;
BEGIN
 IF p_round_id IS NULL THEN RETURN NULL;END IF;
 SELECT * INTO p FROM cold_private.rounds WHERE id=p_round_id FOR UPDATE;
 -- Waiting for another action's row lock must not preserve a pre-deadline clock.
 stamp:=pg_catalog.clock_timestamp();
 IF p.id IS NULL OR p.closed_at IS NOT NULL THEN RETURN p;END IF;
 IF p.deadline IS NOT NULL AND stamp>=p.deadline THEN RETURN cold_private.close(p,'time');END IF;
 SELECT * INTO g FROM cold_private.games WHERE id=p.game_id;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.unnest(g.roster) AS x(id) JOIN cold_private.members m ON m.id=x.id
   WHERE m.left_at IS NULL AND NOT EXISTS(SELECT 1 FROM cold_private.picks k WHERE k.round_id=p.id AND k.member_id=m.id)) THEN
  RETURN cold_private.close(p,'all');
 END IF;
 RETURN p;
END $$;
-- Before a round closes nobody, host included, sees a choice or a temperature: only who has picked.
CREATE FUNCTION cold_private.round_json(p cold_private.rounds,p_viewer uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$
BEGIN
 IF p.id IS NULL THEN RETURN NULL;END IF;
 RETURN pg_catalog.jsonb_build_object('id',p.id,'ordinal',p.ordinal,'q',p.q_text,'opts',p.opts,
  'open_at',cold_private.ms(p.open_at),'deadline',cold_private.ms(p.deadline),'closed',p.closed_at IS NOT NULL,'reason',p.reason,
  'picked',(SELECT COALESCE(pg_catalog.jsonb_agg(k.member_id ORDER BY k.created_at,k.id),'[]') FROM cold_private.picks k WHERE k.round_id=p.id),
  'mine',(SELECT k.choice FROM cold_private.picks k WHERE k.round_id=p.id AND p_viewer IS NOT NULL AND k.member_id=p_viewer),
  'chills',CASE WHEN p.closed_at IS NOT NULL THEN pg_catalog.to_jsonb(p.chills) END,
  'picks',CASE WHEN p.closed_at IS NOT NULL THEN (SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('member',s.member_id,'choice',s.choice,'points',s.points) ORDER BY s.member_id),'[]') FROM cold_private.scored(p.id) s) END);
END $$;
CREATE FUNCTION cold_private.game_json(p_game_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE g cold_private.games;
BEGIN
 SELECT * INTO g FROM cold_private.games WHERE id=p_game_id;IF g.id IS NULL THEN RETURN NULL;END IF;
 RETURN pg_catalog.jsonb_build_object('id',g.id,'finished',g.finished_at IS NOT NULL,
  'rounds',(SELECT pg_catalog.count(*) FROM cold_private.rounds WHERE game_id=g.id AND closed_at IS NOT NULL),
  'roster',(SELECT pg_catalog.jsonb_agg(cold_private.member_json(m)||pg_catalog.jsonb_build_object('score',
     (SELECT COALESCE(pg_catalog.sum(s.points),0) FROM cold_private.rounds d CROSS JOIN LATERAL cold_private.scored(d.id) s WHERE d.game_id=g.id AND s.member_id=m.id)) ORDER BY o.ord)
   FROM pg_catalog.unnest(g.roster) WITH ORDINALITY AS o(id,ord) JOIN cold_private.members m ON m.id=o.id));
END $$;
CREATE FUNCTION cold_private.room_json(r cold_private.rooms,p_viewer uuid) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE p cold_private.rounds;
BEGIN
 p:=cold_private.settle(r.current_round_id);
 RETURN pg_catalog.jsonb_build_object('id',r.id,'code',r.code,'phase',r.phase,'game_id',r.game_id,'version',r.version,
  'server_now',cold_private.ms(pg_catalog.clock_timestamp()),'expires_at',r.expires_at,
  'game',cold_private.game_json(r.game_id),'round',cold_private.round_json(p,p_viewer));
END $$;
CREATE FUNCTION cold_private.replay(p_request_id uuid,p_operation text,p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE v cold_private.requests;u uuid:=cold_private.uid();
BEGIN
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'Request UUID required' USING ERRCODE='22023';END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text||':'||p_request_id::text,0));
 SELECT * INTO v FROM cold_private.requests WHERE user_id=u AND request_id=p_request_id;
 IF v.request_id IS NULL THEN RETURN NULL;END IF;
 IF v.operation<>p_operation OR v.payload_hash<>pg_catalog.sha256(pg_catalog.convert_to(p_payload::text,'UTF8')) THEN RAISE EXCEPTION 'Request UUID reused with different input' USING ERRCODE='22023';END IF;
 IF NOT EXISTS(SELECT 1 FROM cold_private.rooms WHERE id=v.room_id AND host_user_id=u AND expires_at>pg_catalog.clock_timestamp()) THEN RAISE EXCEPTION 'Room unavailable' USING ERRCODE='42501';END IF;
 RETURN v.response;
END $$;
CREATE FUNCTION cold_private.remember(p_request_id uuid,p_operation text,p_room_id uuid,p_payload jsonb,p_response jsonb) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF (SELECT pg_catalog.count(*) FROM cold_private.requests WHERE room_id=p_room_id)>=20000 THEN RAISE EXCEPTION 'Room operation budget reached' USING ERRCODE='54000';END IF;
 INSERT INTO cold_private.requests(user_id,request_id,operation,room_id,payload_hash,response) VALUES(cold_private.uid(),p_request_id,p_operation,p_room_id,pg_catalog.sha256(pg_catalog.convert_to(p_payload::text,'UTF8')),p_response);
END $$;
CREATE FUNCTION cold_private.version(r cold_private.rooms,p_version bigint) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN IF p_version IS NULL OR p_version<>r.version THEN RAISE EXCEPTION 'Stale host version' USING ERRCODE='PT409';END IF;END $$;
CREATE FUNCTION cold_private.bump(p_room_id uuid,p_phase text,p_round_id uuid,p_game_id uuid) RETURNS cold_private.rooms LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r cold_private.rooms;
BEGIN UPDATE cold_private.rooms SET phase=p_phase,current_round_id=p_round_id,game_id=p_game_id,version=version+1,updated_at=pg_catalog.clock_timestamp() WHERE id=p_room_id RETURNING * INTO r;RETURN r;END $$;
CREATE FUNCTION cold_private.open_round_check(r cold_private.rooms) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF r.current_round_id IS NOT NULL AND (cold_private.settle(r.current_round_id)).closed_at IS NULL THEN RAISE EXCEPTION 'Finish the current question first' USING ERRCODE='42501';END IF;
END $$;

-- ---------- host API ----------
CREATE FUNCTION public.cold_create_room(p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;u uuid:=cold_private.uid();old jsonb;payload jsonb:='{}'::jsonb;c text;i integer;attempt integer;alpha constant text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
BEGIN
 old:=cold_private.replay(p_request_id,'create',payload);IF old IS NOT NULL THEN RETURN old;END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cold-create:'||u::text,0));
 IF (SELECT pg_catalog.count(*) FROM cold_private.rooms WHERE host_user_id=u AND expires_at>pg_catalog.clock_timestamp())>=5 THEN RAISE EXCEPTION 'Active room limit reached' USING ERRCODE='54000';END IF;
 FOR attempt IN 1..20 LOOP
  c:='';FOR i IN 0..4 LOOP c:=c||pg_catalog.substr(alpha,1+(pg_catalog.get_byte(pg_catalog.uuid_send(pg_catalog.gen_random_uuid()),i)%pg_catalog.char_length(alpha)),1);END LOOP;
  INSERT INTO cold_private.rooms(code,host_user_id) VALUES(c,u) ON CONFLICT(code) DO NOTHING RETURNING * INTO r;EXIT WHEN r.id IS NOT NULL;
 END LOOP;
 IF r.id IS NULL THEN RAISE EXCEPTION 'Could not allocate room' USING ERRCODE='54000';END IF;
 old:=cold_private.room_json(r,NULL);PERFORM cold_private.remember(p_request_id,'create',r.id,payload,old);RETURN old;
END $$;
CREATE FUNCTION public.cold_host_state(p_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;
BEGIN
 r:=cold_private.room_for(p_code,true);
 RETURN cold_private.room_json(r,NULL)||pg_catalog.jsonb_build_object('members',
  (SELECT COALESCE(pg_catalog.jsonb_agg(cold_private.member_json(m) ORDER BY m.joined_at,m.id),'[]') FROM cold_private.members m WHERE m.room_id=r.id AND m.left_at IS NULL));
END $$;
CREATE FUNCTION public.cold_begin_game(p_code text,p_config jsonb,p_expected_version bigint,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;g cold_private.games;old jsonb;ids uuid[]:='{}';v jsonb;mid uuid;
 payload jsonb:=pg_catalog.jsonb_build_object('code',p_code,'config',p_config,'version',p_expected_version);
BEGIN
 old:=cold_private.replay(p_request_id,'begin',payload);IF old IS NOT NULL THEN RETURN old;END IF;
 r:=cold_private.room_for(p_code,true,true);PERFORM cold_private.version(r,p_expected_version);PERFORM cold_private.open_round_check(r);
 IF pg_catalog.jsonb_typeof(p_config) IS DISTINCT FROM 'object' OR pg_catalog.jsonb_typeof(p_config->'roster') IS DISTINCT FROM 'array' OR pg_catalog.jsonb_array_length(p_config->'roster') NOT BETWEEN 2 AND 10 THEN RAISE EXCEPTION 'Choose 2 to 10 players' USING ERRCODE='22023';END IF;
 FOR v IN SELECT value FROM pg_catalog.jsonb_array_elements(p_config->'roster') LOOP
  IF pg_catalog.jsonb_typeof(v)<>'string' OR (v#>>'{}')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN RAISE EXCEPTION 'Invalid player' USING ERRCODE='22023';END IF;
  mid:=(v#>>'{}')::uuid;
  IF mid=ANY(ids) THEN RAISE EXCEPTION 'Duplicate player' USING ERRCODE='22023';END IF;
  IF NOT cold_private.live(mid,r.id) THEN RAISE EXCEPTION 'Players changed; refresh the list' USING ERRCODE='PT412';END IF;
  ids:=pg_catalog.array_append(ids,mid);
 END LOOP;
 IF (SELECT pg_catalog.count(*) FROM cold_private.games WHERE room_id=r.id)>=50 THEN RAISE EXCEPTION 'Room game limit reached' USING ERRCODE='54000';END IF;
 UPDATE cold_private.games SET finished_at=COALESCE(finished_at,pg_catalog.clock_timestamp()) WHERE id=r.game_id;
 INSERT INTO cold_private.games(room_id,roster) VALUES(r.id,ids) RETURNING * INTO g;
 r:=cold_private.bump(r.id,'play',NULL,g.id);
 old:=cold_private.room_json(r,NULL);PERFORM cold_private.remember(p_request_id,'begin',r.id,payload,old);RETURN old;
END $$;
-- p_round: {q, opts:[4 to 8 strings], chills:[one integer 0 to 10 per option, exactly one 0 and one 10], window_ms?}
CREATE FUNCTION public.cold_open_round(p_code text,p_game_id uuid,p_round jsonb,p_expected_version bigint,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;g cold_private.games;p cold_private.rounds;old jsonb;v jsonb;op jsonb;n integer;ch integer[]:='{}';ord integer;stamp timestamptz;win integer;
 payload jsonb:=pg_catalog.jsonb_build_object('code',p_code,'game',p_game_id,'round',p_round,'version',p_expected_version);
BEGIN
 old:=cold_private.replay(p_request_id,'open',payload);IF old IS NOT NULL THEN RETURN old;END IF;
 r:=cold_private.room_for(p_code,true,true);PERFORM cold_private.version(r,p_expected_version);
 IF p_game_id IS NULL OR p_game_id IS DISTINCT FROM r.game_id THEN RAISE EXCEPTION 'Current game required' USING ERRCODE='42501';END IF;
 SELECT * INTO g FROM cold_private.games WHERE id=r.game_id;
 IF g.finished_at IS NOT NULL OR r.phase<>'play' THEN RAISE EXCEPTION 'Game not in play' USING ERRCODE='42501';END IF;
 PERFORM cold_private.open_round_check(r);
 IF pg_catalog.jsonb_typeof(p_round) IS DISTINCT FROM 'object' OR pg_catalog.jsonb_typeof(p_round->'q') IS DISTINCT FROM 'string' OR pg_catalog.char_length(p_round->>'q') NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid question' USING ERRCODE='22023';END IF;
 op:=p_round->'opts';
 IF pg_catalog.jsonb_typeof(op) IS DISTINCT FROM 'array' OR pg_catalog.jsonb_array_length(op) NOT BETWEEN 4 AND 8 THEN RAISE EXCEPTION 'Wrong number of options' USING ERRCODE='22023';END IF;
 n:=pg_catalog.jsonb_array_length(op);
 FOR v IN SELECT value FROM pg_catalog.jsonb_array_elements(op) LOOP IF pg_catalog.jsonb_typeof(v)<>'string' OR pg_catalog.char_length(v#>>'{}') NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Invalid option' USING ERRCODE='22023';END IF;END LOOP;
 IF pg_catalog.jsonb_typeof(p_round->'chills') IS DISTINCT FROM 'array' OR pg_catalog.jsonb_array_length(p_round->'chills')<>n THEN RAISE EXCEPTION 'One temperature per option' USING ERRCODE='22023';END IF;
 FOR v IN SELECT value FROM pg_catalog.jsonb_array_elements(p_round->'chills') LOOP
  IF pg_catalog.jsonb_typeof(v)<>'number' OR (v#>>'{}')!~'^([0-9]|10)$' THEN RAISE EXCEPTION 'Invalid temperature' USING ERRCODE='22023';END IF;
  ch:=pg_catalog.array_append(ch,(v#>>'{}')::integer);
 END LOOP;
 IF (SELECT pg_catalog.count(*) FROM pg_catalog.unnest(ch) x WHERE x=0)<>1 OR (SELECT pg_catalog.count(*) FROM pg_catalog.unnest(ch) x WHERE x=10)<>1 THEN RAISE EXCEPTION 'Exactly one right answer and one coldest answer' USING ERRCODE='22023';END IF;
 IF p_round ? 'window_ms' THEN
  IF pg_catalog.jsonb_typeof(p_round->'window_ms')<>'number' OR (p_round->>'window_ms')!~'^[0-9]{4,6}$' OR (p_round->>'window_ms')::integer NOT BETWEEN 5000 AND 180000 THEN RAISE EXCEPTION 'Invalid window' USING ERRCODE='22023';END IF;
  win:=(p_round->>'window_ms')::integer;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_catalog.jsonb_object_keys(p_round) k WHERE k NOT IN ('q','opts','chills','window_ms')) THEN RAISE EXCEPTION 'Unknown round field' USING ERRCODE='22023';END IF;
 SELECT COALESCE(pg_catalog.max(ordinal),0)+1 INTO ord FROM cold_private.rounds WHERE game_id=g.id;
 IF ord>500 THEN RAISE EXCEPTION 'Game question limit reached' USING ERRCODE='54000';END IF;
 stamp:=pg_catalog.clock_timestamp();
 INSERT INTO cold_private.rounds(room_id,game_id,ordinal,q_text,opts,chills,open_at,deadline)
 VALUES(r.id,g.id,ord,p_round->>'q',op,ch,stamp,CASE WHEN win IS NULL THEN NULL ELSE stamp+pg_catalog.make_interval(secs=>win/1000.0) END) RETURNING * INTO p;
 r:=cold_private.bump(r.id,'play',p.id,g.id);
 old:=cold_private.room_json(r,NULL);PERFORM cold_private.remember(p_request_id,'open',r.id,payload,old);RETURN old;
END $$;
-- The host may close a round early (someone has gone quiet). It cannot pick for anyone or change a score.
CREATE FUNCTION public.cold_end_round(p_code text,p_round_id uuid,p_expected_version bigint,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;p cold_private.rounds;old jsonb;
 payload jsonb:=pg_catalog.jsonb_build_object('code',p_code,'round',p_round_id,'version',p_expected_version);
BEGIN
 old:=cold_private.replay(p_request_id,'end',payload);IF old IS NOT NULL THEN RETURN old;END IF;
 r:=cold_private.room_for(p_code,true,true);PERFORM cold_private.version(r,p_expected_version);
 IF p_round_id IS NULL OR p_round_id IS DISTINCT FROM r.current_round_id THEN RAISE EXCEPTION 'Current question required' USING ERRCODE='42501';END IF;
 p:=cold_private.settle(p_round_id);
 IF p.closed_at IS NULL THEN p:=cold_private.close(p,'host');END IF;
 r:=cold_private.bump(r.id,r.phase,r.current_round_id,r.game_id);
 old:=cold_private.room_json(r,NULL);PERFORM cold_private.remember(p_request_id,'end',r.id,payload,old);RETURN old;
END $$;
CREATE FUNCTION public.cold_set_phase(p_code text,p_phase text,p_expected_version bigint,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;g cold_private.games;old jsonb;
 payload jsonb:=pg_catalog.jsonb_build_object('code',p_code,'phase',p_phase,'version',p_expected_version);
BEGIN
 old:=cold_private.replay(p_request_id,'phase',payload);IF old IS NOT NULL THEN RETURN old;END IF;
 r:=cold_private.room_for(p_code,true,true);PERFORM cold_private.version(r,p_expected_version);PERFORM cold_private.open_round_check(r);
 SELECT * INTO g FROM cold_private.games WHERE id=r.game_id;
 IF p_phase IN ('lobby','final') THEN
  IF p_phase='final' AND g.id IS NULL THEN RAISE EXCEPTION 'No game in progress' USING ERRCODE='42501';END IF;
  UPDATE cold_private.games SET finished_at=COALESCE(finished_at,pg_catalog.clock_timestamp()) WHERE id=g.id;
 ELSE RAISE EXCEPTION 'Invalid phase' USING ERRCODE='22023';END IF;
 r:=cold_private.bump(r.id,p_phase,r.current_round_id,r.game_id);
 old:=cold_private.room_json(r,NULL);PERFORM cold_private.remember(p_request_id,'phase',r.id,payload,old);RETURN old;
END $$;

-- ---------- player API ----------
CREATE FUNCTION public.cold_preview(p_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;u uuid:=cold_private.uid();
BEGIN
 SELECT * INTO r FROM cold_private.rooms WHERE code=pg_catalog.upper(pg_catalog.btrim(p_code)) AND expires_at>pg_catalog.clock_timestamp();
 IF r.id IS NULL THEN RETURN NULL;END IF;RETURN pg_catalog.jsonb_build_object('code',r.code,'phase',r.phase);
END $$;
CREATE FUNCTION public.cold_join(p_code text,p_name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;m cold_private.members;u uuid:=cold_private.uid();nm text:=pg_catalog.regexp_replace(pg_catalog.btrim(p_name),'\s+',' ','g');
BEGIN
 r:=cold_private.room_for(p_code,false,true);
 IF nm IS NULL OR pg_catalog.char_length(nm) NOT BETWEEN 1 AND 14 OR nm ~ '[[:cntrl:]]' THEN RAISE EXCEPTION 'Name must have 1 to 14 characters' USING ERRCODE='22023';END IF;
 SELECT * INTO m FROM cold_private.members WHERE room_id=r.id AND user_id=u AND left_at IS NULL;
 IF m.id IS NOT NULL THEN RETURN cold_private.member_json(m);END IF;
 IF EXISTS(SELECT 1 FROM cold_private.members WHERE room_id=r.id AND left_at IS NULL AND pg_catalog.lower(name)=pg_catalog.lower(nm)) THEN RAISE EXCEPTION 'That name is taken in this room' USING ERRCODE='23505';END IF;
 IF (SELECT pg_catalog.count(*) FROM cold_private.members WHERE room_id=r.id AND left_at IS NULL)>=30 OR (SELECT pg_catalog.count(*) FROM cold_private.members WHERE room_id=r.id)>=300 THEN RAISE EXCEPTION 'Room player limit reached' USING ERRCODE='54000';END IF;
 INSERT INTO cold_private.members(room_id,user_id,name) VALUES(r.id,u,nm) RETURNING * INTO m;RETURN cold_private.member_json(m);
END $$;
CREATE FUNCTION public.cold_my_membership(p_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;m cold_private.members;
BEGIN r:=cold_private.room_for(p_code,false);SELECT * INTO m FROM cold_private.members WHERE room_id=r.id AND user_id=cold_private.uid() AND left_at IS NULL;IF m.id IS NULL THEN RETURN NULL;END IF;RETURN cold_private.member_json(m);END $$;
CREATE FUNCTION public.cold_leave(p_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;
BEGIN r:=cold_private.room_for(p_code,false,true);UPDATE cold_private.members SET left_at=pg_catalog.clock_timestamp() WHERE room_id=r.id AND user_id=cold_private.uid() AND left_at IS NULL;RETURN pg_catalog.jsonb_build_object('left',true);END $$;
-- A player's poll also records that they are still here.
CREATE FUNCTION public.cold_player_state(p_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;m cold_private.members;
BEGIN
 r:=cold_private.room_for(p_code,false);m:=cold_private.member_for(r.id);
 UPDATE cold_private.members SET last_seen=pg_catalog.clock_timestamp() WHERE id=m.id RETURNING * INTO m;
 RETURN cold_private.room_json(r,m.id)||pg_catalog.jsonb_build_object('me',cold_private.member_json(m));
END $$;
-- Picking: once per player per round, only for players in the game, only while the round is open. Picks never change.
CREATE FUNCTION public.cold_pick(p_code text,p_round_id uuid,p_choice integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r cold_private.rooms;m cold_private.members;p cold_private.rounds;g cold_private.games;k cold_private.picks;stamp timestamptz;
BEGIN
 r:=cold_private.room_for(p_code,false);m:=cold_private.member_for(r.id);
 IF p_round_id IS NULL OR p_round_id IS DISTINCT FROM r.current_round_id THEN RAISE EXCEPTION 'This question has closed' USING ERRCODE='42501';END IF;
 p:=cold_private.settle(p_round_id);
 IF p_choice IS NULL OR p_choice<0 OR p_choice>=pg_catalog.cardinality(p.chills) THEN RAISE EXCEPTION 'Invalid choice' USING ERRCODE='22023';END IF;
 SELECT * INTO k FROM cold_private.picks WHERE round_id=p.id AND member_id=m.id;
 IF k.id IS NOT NULL THEN
  IF k.choice<>p_choice THEN RAISE EXCEPTION 'Pick already locked in' USING ERRCODE='22023';END IF;
  RETURN cold_private.room_json(r,m.id)||pg_catalog.jsonb_build_object('me',cold_private.member_json(m));
 END IF;
 SELECT * INTO g FROM cold_private.games WHERE id=p.game_id;
 IF NOT(m.id=ANY(g.roster)) THEN RAISE EXCEPTION 'You are not in this game' USING ERRCODE='42501';END IF;
 stamp:=pg_catalog.clock_timestamp();
 IF p.closed_at IS NOT NULL OR (p.deadline IS NOT NULL AND stamp>=p.deadline) THEN RAISE EXCEPTION 'This question has closed' USING ERRCODE='42501';END IF;
 INSERT INTO cold_private.picks(round_id,member_id,choice,created_at) VALUES(p.id,m.id,p_choice,stamp);
 UPDATE cold_private.members SET last_seen=stamp WHERE id=m.id RETURNING * INTO m;
 RETURN cold_private.room_json(r,m.id)||pg_catalog.jsonb_build_object('me',cold_private.member_json(m));
END $$;

-- Explicit object revocations defeat global default grants as well as PUBLIC's
-- default function EXECUTE. Future private objects must repeat these revocations.
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA cold_private FROM PUBLIC,anon,authenticated;
DO $api_grants$
DECLARE f record;
BEGIN
 FOR f IN SELECT p.oid::regprocedure AS signature FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'cold\_%' ESCAPE '\' LOOP
  EXECUTE pg_catalog.format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated',f.signature);
  EXECUTE pg_catalog.format('GRANT EXECUTE ON FUNCTION %s TO authenticated',f.signature);
 END LOOP;
END $api_grants$;
