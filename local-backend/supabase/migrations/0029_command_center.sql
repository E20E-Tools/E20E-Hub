-- Internal workflow only. Customer-visible states, identities and replies stay intact.
CREATE TABLE public.command_cases (
  request_id uuid PRIMARY KEY REFERENCES public.suggestion_requests(id) ON DELETE CASCADE,
  stage text CHECK (stage IN ('new','review','doing','waiting','done')),
  priority smallint NOT NULL DEFAULT 1 CHECK (priority BETWEEN 0 AND 3),
  owner_id uuid, due_at timestamptz, archived_at timestamptz,
  linked_id uuid REFERENCES public.suggestion_requests(id) ON DELETE SET NULL,
  revision integer NOT NULL DEFAULT 0, CHECK (request_id <> linked_id)
);
--> statement-breakpoint
CREATE TABLE public.command_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.suggestion_requests(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL, action text NOT NULL, note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX command_history_by_case ON public.command_history(request_id, created_at);
--> statement-breakpoint
CREATE TABLE public.command_metrics (
  day date NOT NULL, dimension text NOT NULL, label text NOT NULL,
  hits bigint NOT NULL DEFAULT 1 CHECK(hits>0), PRIMARY KEY(day,dimension,label)
);
--> statement-breakpoint
CREATE TABLE public.command_reports (
  period text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL CHECK(state IN ('sending','sent','failed'))
);
--> statement-breakpoint
ALTER TABLE public.command_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.command_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.command_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.command_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.command_cases, public.command_history, public.command_metrics, public.command_reports FROM PUBLIC, anon, authenticated, service_role;
