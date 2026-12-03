-- Architecture snapshots for the admin "Architecture & diagrams" tab: what the running system
-- looks like (tables per schema with row estimates, real foreign keys, backend, deployment,
-- which external services are configured as booleans, scheduled jobs). Written by the server
-- only (service_role): on the first visit of a new deployment, by the "Update now" button and
-- by the monthly job. Admins read them through RLS. Only the newest 24 rows are kept.
CREATE TABLE IF NOT EXISTS public.architecture_snapshots (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  deployment_id text NOT NULL CHECK (length(deployment_id) BETWEEN 1 AND 200),
  source text NOT NULL CHECK (source IN ('first-run', 'manual', 'monthly')),
  data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object' AND octet_length(data::text) <= 1000000)
);
CREATE INDEX IF NOT EXISTS architecture_snapshots_created_idx
  ON public.architecture_snapshots (created_at DESC);
CREATE INDEX IF NOT EXISTS architecture_snapshots_deployment_idx
  ON public.architecture_snapshots (deployment_id);
-- One automatic first-run snapshot per deployment, even when two admins open the tab at once.
CREATE UNIQUE INDEX IF NOT EXISTS architecture_snapshots_first_run_idx
  ON public.architecture_snapshots (deployment_id) WHERE source = 'first-run';

REVOKE ALL ON public.architecture_snapshots FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.architecture_snapshots TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.architecture_snapshots TO service_role;
ALTER TABLE public.architecture_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS architecture_snapshots_admin_read ON public.architecture_snapshots;
CREATE POLICY architecture_snapshots_admin_read ON public.architecture_snapshots
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Keep the newest 24 snapshots.
CREATE OR REPLACE FUNCTION public.prune_architecture_snapshots()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.architecture_snapshots
  WHERE id IN (
    SELECT id FROM public.architecture_snapshots
    ORDER BY created_at DESC, id DESC
    OFFSET 24
  );
  RETURN NULL;
END;
$function$;
REVOKE ALL ON FUNCTION public.prune_architecture_snapshots() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS architecture_snapshots_prune ON public.architecture_snapshots;
CREATE TRIGGER architecture_snapshots_prune
  AFTER INSERT ON public.architecture_snapshots
  FOR EACH STATEMENT EXECUTE FUNCTION public.prune_architecture_snapshots();

-- Catalog facts for a snapshot: tables of the application schemas with planner row
-- estimates (pg_class.reltuples, -1 when never analysed) and real foreign keys. Names and
-- numbers only, never row contents. Callable by the server (service_role) only.
CREATE OR REPLACE FUNCTION public.architecture_catalog()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  result jsonb;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT jsonb_build_object(
    'tables', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
               'schema', n.nspname,
               'name', c.relname,
               'rows', c.reltuples::bigint)
             ORDER BY n.nspname, c.relname)
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind IN ('r', 'p')
        AND n.nspname IN ('public', 'auth', 'storage', 'selfhost', 'ea_trials')
    ), '[]'::jsonb),
    'foreignKeys', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
               'name', k.conname,
               'fromSchema', fn.nspname,
               'fromTable', fc.relname,
               'fromColumns', (SELECT jsonb_agg(a.attname ORDER BY u.ord)
                               FROM unnest(k.conkey) WITH ORDINALITY u(attnum, ord)
                               JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = u.attnum),
               'toSchema', tn.nspname,
               'toTable', tc.relname,
               'toColumns', (SELECT jsonb_agg(a.attname ORDER BY u.ord)
                             FROM unnest(k.confkey) WITH ORDINALITY u(attnum, ord)
                             JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = u.attnum))
             ORDER BY fn.nspname, fc.relname, k.conname)
      FROM pg_constraint k
      JOIN pg_class fc ON fc.oid = k.conrelid
      JOIN pg_namespace fn ON fn.oid = fc.relnamespace
      JOIN pg_class tc ON tc.oid = k.confrelid
      JOIN pg_namespace tn ON tn.oid = tc.relnamespace
      WHERE k.contype = 'f'
        AND fn.nspname IN ('public', 'auth', 'storage', 'selfhost', 'ea_trials')
    ), '[]'::jsonb),
    'postgres', current_setting('server_version')
  ) INTO result;
  RETURN result;
END;
$function$;
REVOKE ALL ON FUNCTION public.architecture_catalog() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.architecture_catalog() TO service_role;
