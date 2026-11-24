-- Aktivitetshistorik per kandidat. Skrivs bara av triggers, så historiken går inte att förfalska
-- från klienten. Användare får bara läsa.

create table public.activities (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  candidate_id  uuid not null,
  job_id        uuid references public.jobs (id) on delete set null,
  type          text not null check (type in ('candidate_created', 'application_created', 'stage_changed')),
  from_stage    text,
  to_stage      text,
  -- Namnet sparas på raden: en kund kan inte läsa andra användares profiler via RLS.
  actor_id      uuid references auth.users (id) on delete set null,
  actor_name    text,
  created_at    timestamptz not null default now(),
  foreign key (candidate_id, company_id) references public.candidates (id, company_id) on delete cascade
);

create index on public.activities (candidate_id, created_at desc);
create index on public.activities (company_id);

grant select on public.activities to authenticated;
grant select, insert, update, delete on public.activities to service_role;

alter table public.activities enable row level security;

create policy "activities: läs eget företag eller admin" on public.activities
  for select to authenticated
  using (public.is_admin() or company_id = public.my_company_id());

create or replace function public.current_actor_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(full_name, email) from public.profiles where id = (select auth.uid());
$$;

revoke execute on function public.current_actor_name() from public, anon, authenticated;

create or replace function public.log_candidate_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activities (company_id, candidate_id, type, actor_id, actor_name)
  values (new.company_id, new.id, 'candidate_created', auth.uid(), public.current_actor_name());
  return new;
end;
$$;

create or replace function public.log_application_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activities (company_id, candidate_id, job_id, type, to_stage, actor_id, actor_name)
    values (new.company_id, new.candidate_id, new.job_id, 'application_created', new.stage,
            auth.uid(), public.current_actor_name());
  elsif new.stage is distinct from old.stage then
    insert into public.activities (company_id, candidate_id, job_id, type, from_stage, to_stage, actor_id, actor_name)
    values (new.company_id, new.candidate_id, new.job_id, 'stage_changed', old.stage, new.stage,
            auth.uid(), public.current_actor_name());
  end if;
  return new;
end;
$$;

revoke execute on function public.log_candidate_created()  from public, anon, authenticated;
revoke execute on function public.log_application_change() from public, anon, authenticated;

create trigger candidates_log_created
  after insert on public.candidates
  for each row execute function public.log_candidate_created();

create trigger applications_log_change
  after insert or update of stage on public.applications
  for each row execute function public.log_application_change();
