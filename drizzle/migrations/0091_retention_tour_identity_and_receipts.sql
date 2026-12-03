-- Review d4b28b6 (data retention):
-- * archy_tour_visits keeps a copy of the guest's name and e-mail; 0090 removes the guest
--   registration after 90 days, so the copy is now blanked after 90 days too (the visit row
--   stays for the tour statistics).
-- * journey_event_receipts are idempotency keys only: kept 7 days instead of forever.
-- * assistant_replies (deprecated in 0074, a few replies from Oct-Nov 2026): removed after
--   90 days like stored chats.
-- * Each kind of row is deleted in up to 10 batches per run (was one batch of 5000), so a
--   day with more new rows than one batch no longer leaves a growing backlog.

CREATE INDEX IF NOT EXISTS journey_event_receipts_created_idx
  ON public.journey_event_receipts (created_at);
CREATE INDEX IF NOT EXISTS archy_tour_visits_identity_started_idx
  ON public.archy_tour_visits (started_at)
  WHERE visitor_email <> '' OR visitor_name <> '';

CREATE OR REPLACE FUNCTION public.run_daily_maintenance(_batch integer DEFAULT 5000)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  rate_removed integer := 0;
  visits_removed integer := 0;
  telemetry_removed integer := 0;
  chats_removed integer := 0;
  registrations_removed integer := 0;
  receipts_removed integer := 0;
  replies_removed integer := 0;
  tour_identities_cleared integer := 0;
  step integer;
  i integer;
  visit_days integer;
  telemetry_days integer;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF _batch < 1 OR _batch > 10000 THEN RAISE EXCEPTION 'Invalid bounds'; END IF;

  -- Rate-limit history: every window is at most one day, so 7 days is always safe.
  FOR i IN 1..10 LOOP
    DELETE FROM public.rate_limit_events
    WHERE id IN (
      SELECT id FROM public.rate_limit_events
      WHERE created_at < now() - interval '7 days'
      ORDER BY id
      LIMIT _batch
    );
    GET DIAGNOSTICS step = ROW_COUNT;
    rate_removed := rate_removed + step;
    EXIT WHEN step < _batch;
  END LOOP;

  SELECT p.days INTO visit_days FROM public.retention_policies p WHERE p.data_type = 'visits';
  visit_days := COALESCE(visit_days, 90);
  FOR i IN 1..10 LOOP
    DELETE FROM public.site_visits
    WHERE ctid IN (
      SELECT ctid FROM public.site_visits
      WHERE first_seen_at < now() - make_interval(days => visit_days)
      ORDER BY first_seen_at
      LIMIT _batch
    );
    GET DIAGNOSTICS step = ROW_COUNT;
    visits_removed := visits_removed + step;
    EXIT WHEN step < _batch;
  END LOOP;

  SELECT p.days INTO telemetry_days FROM public.retention_policies p WHERE p.data_type = 'telemetry';
  telemetry_days := COALESCE(telemetry_days, 30);
  FOR i IN 1..10 LOOP
    DELETE FROM public.application_telemetry
    WHERE id IN (
      SELECT id FROM public.application_telemetry
      WHERE created_at < now() - make_interval(days => telemetry_days)
      ORDER BY created_at, id
      LIMIT _batch
    );
    GET DIAGNOSTICS step = ROW_COUNT;
    telemetry_removed := telemetry_removed + step;
    EXIT WHEN step < _batch;
  END LOOP;

  -- Archy guest registrations (name, email, first question): three months, as stored chats.
  FOR i IN 1..10 LOOP
    DELETE FROM public.assistant_registrations
    WHERE id IN (
      SELECT id FROM public.assistant_registrations
      WHERE created_at < now() - interval '90 days'
      ORDER BY created_at
      LIMIT _batch
    );
    GET DIAGNOSTICS step = ROW_COUNT;
    registrations_removed := registrations_removed + step;
    EXIT WHEN step < _batch;
  END LOOP;

  -- The guest's name and e-mail copied onto a tour visit: blanked after the same 90 days.
  FOR i IN 1..10 LOOP
    UPDATE public.archy_tour_visits
    SET visitor_name = '', visitor_email = ''
    WHERE id IN (
      SELECT id FROM public.archy_tour_visits
      WHERE started_at < now() - interval '90 days'
        AND (visitor_email <> '' OR visitor_name <> '')
      ORDER BY started_at
      LIMIT _batch
    );
    GET DIAGNOSTICS step = ROW_COUNT;
    tour_identities_cleared := tour_identities_cleared + step;
    EXIT WHEN step < _batch;
  END LOOP;

  -- Journey idempotency keys: a retry never comes days later.
  FOR i IN 1..10 LOOP
    DELETE FROM public.journey_event_receipts
    WHERE event_key IN (
      SELECT event_key FROM public.journey_event_receipts
      WHERE created_at < now() - interval '7 days'
      ORDER BY created_at
      LIMIT _batch
    );
    GET DIAGNOSTICS step = ROW_COUNT;
    receipts_removed := receipts_removed + step;
    EXIT WHEN step < _batch;
  END LOOP;

  -- Deprecated assistant replies (no longer written): 90 days.
  DELETE FROM public.assistant_replies
  WHERE created_at < now() - interval '90 days';
  GET DIAGNOSTICS replies_removed = ROW_COUNT;

  -- Chats last: the purge briefly locks support requests, so it runs after the other deletes.
  FOR i IN 1..10 LOOP
    step := public.purge_expired_chats_bounded();
    chats_removed := chats_removed + step;
    EXIT WHEN step < 100;
  END LOOP;

  INSERT INTO public.admin_activity(actor_id, actor_email, action, target)
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    'system',
    'retention.daily_cleanup',
    'chats=' || chats_removed || ' rate_limits=' || rate_removed || ' visits=' || visits_removed
      || ' telemetry=' || telemetry_removed || ' registrations=' || registrations_removed
      || ' tour_identities=' || tour_identities_cleared || ' receipts=' || receipts_removed
      || ' old_replies=' || replies_removed
  );

  RETURN jsonb_build_object(
    'chats', chats_removed,
    'rate_limits', rate_removed,
    'visits', visits_removed,
    'telemetry', telemetry_removed,
    'registrations', registrations_removed,
    'tour_identities', tour_identities_cleared,
    'receipts', receipts_removed,
    'old_replies', replies_removed
  );
END
$function$;

REVOKE ALL ON FUNCTION public.run_daily_maintenance(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_daily_maintenance(integer) TO service_role;
