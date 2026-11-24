-- Lagringsminimering (GDPR art. 5) behöver veta när en kandidat senast ändrades,
-- inte bara när den skapades. Annars kan en kandidat vars profil ändrades i går
-- flaggas som inaktiv i över ett år.

alter table public.candidates
  add column updated_at timestamptz not null default now();

update public.candidates set updated_at = created_at;

create trigger candidates_touch_updated_at
  before update on public.candidates
  for each row execute function public.touch_updated_at();
