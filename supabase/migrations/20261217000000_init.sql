-- Diet App: schema per la sincronizzazione dei dati di una famiglia.
--
-- Ogni tabella di dati ha le stesse colonne di servizio:
--   household_id  la famiglia a cui appartiene la riga (fa parte della chiave);
--   deleted       le righe non si cancellano: si segnano, così gli altri dispositivi lo sanno;
--   rev           numero di revisione da una sequenza unica, aggiornato a ogni scrittura:
--                 i client scaricano solo le righe con rev maggiore dell'ultima vista;
--   updated_at    ora dell'ultima scrittura, solo informativa.
-- Gli id di partecipanti e ricette li genera il client (testo), anche offline.

-- Famiglie e membri -----------------------------------------------------------

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'La mia famiglia',
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_id on public.household_members (user_id);

-- Revisioni --------------------------------------------------------------------

create sequence public.sync_rev;

create function public.touch_sync_row() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.rev := nextval('public.sync_rev');
  new.updated_at := now();
  return new;
end;
$$;

-- Dati -------------------------------------------------------------------------

create table public.participants (
  household_id uuid not null references public.households (id) on delete cascade,
  id text not null,
  name text not null default '',
  tone text not null default 'green',
  usual_slots text[] not null default '{}',
  position integer not null default 0,
  deleted boolean not null default false,
  rev bigint not null default nextval('public.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table public.recipes (
  household_id uuid not null references public.households (id) on delete cascade,
  id text not null,
  name text not null default '',
  slots text[] not null default '{}',
  ingredients jsonb not null default '[]',
  notes text not null default '',
  -- per partecipante, i giorni (0 = lunedì) in cui la ricetta non è ammessa
  excluded_days jsonb not null default '{}',
  deleted boolean not null default false,
  rev bigint not null default nextval('public.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table public.meals (
  household_id uuid not null references public.households (id) on delete cascade,
  date date not null,
  slot text not null check (slot in ('breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner')),
  -- [{ "recipeId": "...", "participantIds": ["..."] }]: un piatto per tutti o uno per persona
  portions jsonb not null default '[]',
  deleted boolean not null default false,
  rev bigint not null default nextval('public.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, date, slot)
);

create table public.shopping_checks (
  household_id uuid not null references public.households (id) on delete cascade,
  -- lunedì della settimana della lista
  week_start date not null,
  -- nome del prodotto in minuscolo e unità, es. "pasta integrale|g"
  item_key text not null,
  deleted boolean not null default false,
  rev bigint not null default nextval('public.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, week_start, item_key)
);

create index participants_rev on public.participants (household_id, rev);
create index recipes_rev on public.recipes (household_id, rev);
create index meals_rev on public.meals (household_id, rev);
create index shopping_checks_rev on public.shopping_checks (household_id, rev);

create trigger touch before insert or update on public.participants for each row execute function public.touch_sync_row();
create trigger touch before insert or update on public.recipes for each row execute function public.touch_sync_row();
create trigger touch before insert or update on public.meals for each row execute function public.touch_sync_row();
create trigger touch before insert or update on public.shopping_checks for each row execute function public.touch_sync_row();

-- Accesso: ognuno vede e modifica solo le famiglie di cui è membro ---------------

create function public.is_household_member(target uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = target and m.user_id = (select auth.uid())
  );
$$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.participants enable row level security;
alter table public.recipes enable row level security;
alter table public.meals enable row level security;
alter table public.shopping_checks enable row level security;

create policy "i membri vedono la famiglia" on public.households
  for select to authenticated using (public.is_household_member(id));

create policy "i membri vedono i membri" on public.household_members
  for select to authenticated using (public.is_household_member(household_id));

-- Sulle tabelle di dati: lettura, inserimento e aggiornamento (l'upsert li usa tutti).
-- Nessuna cancellazione: si segna deleted = true.
do $$
declare
  t text;
begin
  foreach t in array array['participants', 'recipes', 'meals', 'shopping_checks'] loop
    execute format('create policy "i membri leggono" on public.%I for select to authenticated using (public.is_household_member(household_id))', t);
    execute format('create policy "i membri inseriscono" on public.%I for insert to authenticated with check (public.is_household_member(household_id))', t);
    execute format('create policy "i membri aggiornano" on public.%I for update to authenticated using (public.is_household_member(household_id)) with check (public.is_household_member(household_id))', t);
  end loop;
end;
$$;

-- Primo accesso ------------------------------------------------------------------

-- Restituisce la famiglia dell'utente, creandola (con lui come titolare) se non ne ha.
create function public.ensure_household() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  found uuid;
begin
  if me is null then
    raise exception 'accesso richiesto' using errcode = '42501';
  end if;
  -- due schede aperte insieme non devono creare due famiglie
  perform pg_advisory_xact_lock(hashtext(me::text));
  select household_id into found from public.household_members where user_id = me order by created_at limit 1;
  if found is null then
    insert into public.households default values returning id into found;
    insert into public.household_members (household_id, user_id, role) values (found, me, 'owner');
  end if;
  return found;
end;
$$;

revoke execute on function public.ensure_household() from public, anon;
grant execute on function public.ensure_household() to authenticated;
revoke execute on function public.is_household_member(uuid) from public, anon;
grant execute on function public.is_household_member(uuid) to authenticated;
