CREATE TABLE IF NOT EXISTS public.smtp_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled boolean NOT NULL DEFAULT false,
  host text NOT NULL DEFAULT '',
  port integer NOT NULL DEFAULT 465 CHECK (port IN (465, 587)),
  username text NOT NULL DEFAULT '',
  encrypted_password text CHECK (encrypted_password IS NULL OR encrypted_password LIKE 'enc:v1:%'),
  revision integer NOT NULL DEFAULT 0,
  CHECK (NOT enabled OR (host <> '' AND username <> '' AND encrypted_password IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE public.smtp_settings ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE public.smtp_settings FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON TABLE public.smtp_settings TO service_role;
--> statement-breakpoint
INSERT INTO public.smtp_settings (id) VALUES (true) ON CONFLICT DO NOTHING;
