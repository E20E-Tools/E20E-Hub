-- archy_feedback_totals is a view, so it reads live_chat_messages with its owner's rights and
-- skips that table's RLS. The self-host bootstrap grants every public table to anon and
-- authenticated on each setup run, which undoes the revoke in 0077, so visitors could read
-- feedback counts per reply source, model and language. security_invoker makes the view
-- apply the caller's RLS, so the grant no longer matters. The admin page reads it with the
-- service role, which bypasses RLS and still sees every row.
alter view public.archy_feedback_totals set (security_invoker = true);
revoke all on public.archy_feedback_totals from public, anon, authenticated;
grant select on public.archy_feedback_totals to service_role;
