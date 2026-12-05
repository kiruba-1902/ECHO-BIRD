-- Run this non-destructive patch in Supabase SQL Editor if authenticated users
-- receive HTTP 403 ("permission denied for table ...") when RLS is enabled.

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_profiles to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.document_chunks to authenticated;
revoke all on public.user_profiles, public.documents, public.document_chunks from anon;

grant execute on function public.match_document_chunks(
  extensions.vector, real, int, text, text, uuid
) to authenticated;
