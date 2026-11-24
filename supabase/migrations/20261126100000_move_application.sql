-- Ordning på kanban-tavlan sköts av databasen i stället för klienten.
--
-- move_application lägger ett kort på en given plats i en kolumn och numrerar om kolumnen
-- (1, 2, 3 …). Det tål lika positioner, tar inga bråktal som kan ta slut, och ger samma
-- ordning för alla. Funktionen körs med anroparens rättigheter (security invoker), så RLS
-- avgör vilka kort som får flyttas.

create or replace function public.move_application(p_id uuid, p_stage text, p_index integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_company uuid;
  v_ids uuid[];
  v_index integer;
begin
  select company_id into v_company from public.applications where id = p_id for update;
  if not found then
    raise exception 'Ansökan finns inte eller får inte ändras' using errcode = 'P0002';
  end if;

  select coalesce(array_agg(id order by position, created_at, id), '{}')
    into v_ids
    from public.applications
    where company_id = v_company and stage = p_stage and id <> p_id;

  v_index := greatest(0, least(coalesce(p_index, 0), coalesce(array_length(v_ids, 1), 0)));
  v_ids := v_ids[1:v_index] || p_id || v_ids[v_index + 1:];

  -- Stegbytet först och bara om det ändras, så att historiken får exakt en rad.
  update public.applications set stage = p_stage where id = p_id and stage is distinct from p_stage;

  update public.applications a
    set position = o.ord
    from unnest(v_ids) with ordinality as o(id, ord)
    where a.id = o.id and a.position is distinct from o.ord;
end;
$$;

revoke execute on function public.move_application(uuid, text, integer) from public, anon;
grant execute on function public.move_application(uuid, text, integer) to authenticated, service_role;

-- Nya kort hamnar sist i sin kolumn i stället för på position 0.
alter table public.applications alter column position drop default;

create or replace function public.applications_default_position()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.position is null then
    select coalesce(max(position), 0) + 1 into new.position
      from public.applications
      where company_id = new.company_id and stage = new.stage;
  end if;
  return new;
end;
$$;

create trigger applications_default_position
  before insert on public.applications
  for each row execute function public.applications_default_position();

-- Engångsrättning: befintliga kort hade alla position 0. Numrera om per kolumn.
update public.applications a
  set position = r.ord
  from (
    select id, row_number() over (partition by company_id, stage order by position, created_at, id) as ord
    from public.applications
  ) r
  where a.id = r.id;
