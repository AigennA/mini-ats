-- CV-filer (spec 001, K1–K2). Privat bucket; bara PDF, högst 5 MB (kontrolleras av Storage
-- innan filen sparas). Sökvägen är {company_id}/{candidate_id}/{fil}.pdf och mappen avgör åtkomst:
-- det egna företaget eller admin, och kandidaten måste tillhöra företaget i sökvägen.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 5242880, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_access_cv(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.candidates c
    where c.id::text = (storage.foldername(object_name))[2]
      and c.company_id::text = (storage.foldername(object_name))[1]
      and (public.is_admin() or c.company_id = public.my_company_id())
  );
$$;

revoke execute on function public.can_access_cv(text) from public, anon;
grant  execute on function public.can_access_cv(text) to authenticated;

create policy "cvs_select" on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and public.can_access_cv(name));

create policy "cvs_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'cvs' and public.can_access_cv(name));

create policy "cvs_update" on storage.objects for update to authenticated
  using (bucket_id = 'cvs' and public.can_access_cv(name))
  with check (bucket_id = 'cvs' and public.can_access_cv(name));

create policy "cvs_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'cvs' and public.can_access_cv(name));
