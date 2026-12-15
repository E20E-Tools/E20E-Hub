-- Match the public site without requiring a preview URL.
UPDATE public.site_settings
SET design_theme = design_theme || '{"theme":"legacy-to-digital"}'::jsonb
WHERE design_theme->>'theme' = 'transformation-board';
