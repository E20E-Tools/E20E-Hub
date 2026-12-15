-- Keep both lines editable through the existing bilingual footer fields.
-- Only upgrade the original credits. Preserve any custom destinations.
ALTER TABLE public.site_settings
  ALTER COLUMN footer_text SET DEFAULT E'Build with ♥ By TAQNIA.ME & DT.Guide\nالتطبيق متاح للجميع مجانًا بموجب رخصة MIT.',
  ALTER COLUMN footer_text_en SET DEFAULT E'Build with ♥ By TAQNIA.ME & DT.Guide\nFree for everyone under the MIT License.',
  ALTER COLUMN footer_links SET DEFAULT '[{"name":"TAQNIA.ME","url":"https://taqnia.me/"},{"name":"DT.Guide","url":"https://dt.guide/"},{"name":"MIT","url":"https://opensource.org/license/mit"}]'::jsonb;

UPDATE public.site_settings AS site
SET footer_text = DEFAULT, footer_text_en = DEFAULT,
    footer_links = site.footer_links || COALESCE((
      SELECT jsonb_agg(jsonb_build_object('name', entry.name, 'url', entry.url))
      FROM (VALUES
        ('TAQNIA.ME', 'https://taqnia.me/'),
        ('DT.Guide', 'https://dt.guide/'),
        ('MIT', 'https://opensource.org/license/mit')
      ) AS entry(name, url)
      WHERE NOT site.footer_links @> jsonb_build_array(jsonb_build_object('name', entry.name))
    ), '[]'::jsonb)
WHERE footer_text IN ('Build with ♥ By TAQNIA.ME & DT.Guide', 'Built with ♥ by TAQNIA.ME & DT.Guide', 'Build with ♥ By E20E.Tools & DT.Guide')
  AND footer_text_en IN ('', footer_text)
  AND jsonb_array_length(footer_links) <= 17;
