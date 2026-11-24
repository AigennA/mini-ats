create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('admin', 'customer')),
  company_id  uuid references public.companies (id) on delete cascade,
  full_name   text,
  email       text,
  created_at  timestamptz not null default now(),
  constraint customer_has_company check (
    (role = 'customer' and company_id is not null) or
    (role = 'admin'    and company_id is null)
  )
);

create table public.jobs (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  title        text not null check (length(trim(title)) > 0),
  description  text,
  location     text,
  status       text not null default 'open' check (status in ('open', 'closed')),
  created_by   uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  unique (id, company_id)
);

create table public.candidates (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  full_name     text not null check (length(trim(full_name)) > 0),
  email         text,
  phone         text,
  linkedin_url  text,
  notes         text,
  cv_path       text,
  created_by    uuid references auth.users (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  unique (id, company_id)
);

create table public.applications (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  candidate_id  uuid not null,
  job_id        uuid not null,
  stage         text not null default 'new'
                check (stage in ('new', 'contacted', 'interview', 'offer', 'hired', 'rejected')),
  position      double precision not null default 0,
  ai_score      smallint check (ai_score between 1 and 10),
  ai_summary    jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (candidate_id, job_id),
  -- Kandidat och jobb måste tillhöra samma kund som ansökan.
  foreign key (candidate_id, company_id) references public.candidates (id, company_id) on delete cascade,
  foreign key (job_id, company_id)       references public.jobs (id, company_id)       on delete cascade
);

create index on public.profiles (company_id);
create index on public.jobs (company_id);
create index on public.candidates (company_id);
create index on public.applications (company_id);
create index on public.applications (job_id);
create index on public.applications (candidate_id);

-- security definer undviker rekursion när policyer på profiles läser profiles.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.my_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select company_id from public.profiles where id = (select auth.uid());
$$;

revoke execute on function public.is_admin()      from public, anon;
revoke execute on function public.my_company_id() from public, anon;
grant  execute on function public.is_admin()      to authenticated;
grant  execute on function public.my_company_id() to authenticated;

-- app_metadata kan bara sättas med service role, inte av användaren själv.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_app_meta_data ? 'role' then
    insert into public.profiles (id, role, company_id, full_name, email)
    values (
      new.id,
      new.raw_app_meta_data ->> 'role',
      nullif(new.raw_app_meta_data ->> 'company_id', '')::uuid,
      new.raw_user_meta_data ->> 'full_name',
      new.email
    );
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger applications_touch_updated_at
  before update on public.applications
  for each row execute function public.touch_updated_at();


grant select, insert, update, delete
  on public.companies, public.profiles, public.jobs, public.candidates, public.applications
  to authenticated;

alter table public.companies    enable row level security;
alter table public.profiles     enable row level security;
alter table public.jobs         enable row level security;
alter table public.candidates   enable row level security;
alter table public.applications enable row level security;

create policy "companies: läs eget eller admin" on public.companies
  for select to authenticated
  using (public.is_admin() or id = public.my_company_id());

create policy "companies: admin skriver" on public.companies
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "profiles: läs sig själv eller admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "profiles: admin skriver" on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "jobs: eget företag eller admin" on public.jobs
  for all to authenticated
  using (public.is_admin() or company_id = public.my_company_id())
  with check (public.is_admin() or company_id = public.my_company_id());

create policy "candidates: eget företag eller admin" on public.candidates
  for all to authenticated
  using (public.is_admin() or company_id = public.my_company_id())
  with check (public.is_admin() or company_id = public.my_company_id());

create policy "applications: eget företag eller admin" on public.applications
  for all to authenticated
  using (public.is_admin() or company_id = public.my_company_id())
  with check (public.is_admin() or company_id = public.my_company_id());
