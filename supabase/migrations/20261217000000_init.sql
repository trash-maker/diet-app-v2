-- Diet App: schema per la sincronizzazione dei dati di una famiglia.
--
-- Ogni tabella di dati ha le stesse colonne di servizio:
--   household_id  la famiglia a cui appartiene la riga (fa parte della chiave);
--   deleted       le righe non si cancellano: si segnano, così gli altri dispositivi lo sanno;
--   rev           numero di revisione da una sequenza unica, aggiornato a ogni scrittura:
--                 i client scaricano solo le righe con rev maggiore dell'ultima vista;
--   updated_at    ora dell'ultima scrittura, solo informativa.
-- Gli id di partecipanti e ricette li genera il client (testo), anche offline.
--
-- Tutto sta nello schema dedicato diet_app: va aggiunto agli schemi esposti dalle API
-- (Project Settings → Data API → Exposed schemas).

create schema diet_app;

grant usage on schema diet_app to anon, authenticated, service_role;

-- Famiglie e membri -----------------------------------------------------------

create table diet_app.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'La mia famiglia',
  created_at timestamptz not null default now()
);

create table diet_app.household_members (
  household_id uuid not null references diet_app.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_id on diet_app.household_members (user_id);

-- Revisioni --------------------------------------------------------------------

create sequence diet_app.sync_rev;

create function diet_app.touch_sync_row() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.rev := nextval('diet_app.sync_rev');
  new.updated_at := now();
  return new;
end;
$$;

-- Dati -------------------------------------------------------------------------

create table diet_app.participants (
  household_id uuid not null references diet_app.households (id) on delete cascade,
  id text not null,
  name text not null default '',
  tone text not null default 'green',
  usual_slots text[] not null default '{}',
  position integer not null default 0,
  deleted boolean not null default false,
  rev bigint not null default nextval('diet_app.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table diet_app.recipes (
  household_id uuid not null references diet_app.households (id) on delete cascade,
  id text not null,
  name text not null default '',
  slots text[] not null default '{}',
  ingredients jsonb not null default '[]',
  notes text not null default '',
  -- per partecipante, i giorni (0 = lunedì) in cui la ricetta non è ammessa
  excluded_days jsonb not null default '{}',
  deleted boolean not null default false,
  rev bigint not null default nextval('diet_app.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table diet_app.meals (
  household_id uuid not null references diet_app.households (id) on delete cascade,
  date date not null,
  slot text not null check (slot in ('breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner')),
  -- [{ "recipeId": "...", "participantIds": ["..."] }]: un piatto per tutti o uno per persona
  portions jsonb not null default '[]',
  deleted boolean not null default false,
  rev bigint not null default nextval('diet_app.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, date, slot)
);

create table diet_app.shopping_checks (
  household_id uuid not null references diet_app.households (id) on delete cascade,
  -- lunedì della settimana della lista
  week_start date not null,
  -- nome del prodotto in minuscolo e unità, es. "pasta integrale|g"
  item_key text not null,
  deleted boolean not null default false,
  rev bigint not null default nextval('diet_app.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, week_start, item_key)
);

create index participants_rev on diet_app.participants (household_id, rev);
create index recipes_rev on diet_app.recipes (household_id, rev);
create index meals_rev on diet_app.meals (household_id, rev);
create index shopping_checks_rev on diet_app.shopping_checks (household_id, rev);

create trigger touch before insert or update on diet_app.participants for each row execute function diet_app.touch_sync_row();
create trigger touch before insert or update on diet_app.recipes for each row execute function diet_app.touch_sync_row();
create trigger touch before insert or update on diet_app.meals for each row execute function diet_app.touch_sync_row();
create trigger touch before insert or update on diet_app.shopping_checks for each row execute function diet_app.touch_sync_row();

-- Accesso: ognuno vede e modifica solo le famiglie di cui è membro ---------------

create function diet_app.is_household_member(target uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from diet_app.household_members m
    where m.household_id = target and m.user_id = (select auth.uid())
  );
$$;

alter table diet_app.households enable row level security;
alter table diet_app.household_members enable row level security;
alter table diet_app.participants enable row level security;
alter table diet_app.recipes enable row level security;
alter table diet_app.meals enable row level security;
alter table diet_app.shopping_checks enable row level security;

create policy "i membri vedono la famiglia" on diet_app.households
  for select to authenticated using (diet_app.is_household_member(id));

create policy "i membri vedono i membri" on diet_app.household_members
  for select to authenticated using (diet_app.is_household_member(household_id));

-- Sulle tabelle di dati: lettura, inserimento e aggiornamento (l'upsert li usa tutti).
-- Nessuna cancellazione: si segna deleted = true.
do $$
declare
  t text;
begin
  foreach t in array array['participants', 'recipes', 'meals', 'shopping_checks'] loop
    execute format('create policy "i membri leggono" on diet_app.%I for select to authenticated using (diet_app.is_household_member(household_id))', t);
    execute format('create policy "i membri inseriscono" on diet_app.%I for insert to authenticated with check (diet_app.is_household_member(household_id))', t);
    execute format('create policy "i membri aggiornano" on diet_app.%I for update to authenticated using (diet_app.is_household_member(household_id)) with check (diet_app.is_household_member(household_id))', t);
  end loop;
end;
$$;

-- Primo accesso ------------------------------------------------------------------

-- Restituisce la famiglia dell'utente, creandola (con lui come titolare) se non ne ha.
create function diet_app.ensure_household() returns uuid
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
  select household_id into found from diet_app.household_members where user_id = me order by created_at limit 1;
  if found is null then
    insert into diet_app.households default values returning id into found;
    insert into diet_app.household_members (household_id, user_id, role) values (found, me, 'owner');
  end if;
  return found;
end;
$$;

revoke execute on function diet_app.ensure_household() from public, anon;
grant execute on function diet_app.ensure_household() to authenticated;
revoke execute on function diet_app.is_household_member(uuid) from public, anon;
grant execute on function diet_app.is_household_member(uuid) to authenticated;

-- Permessi -------------------------------------------------------------------------
-- Fuori da public Supabase non li concede da sé. Gli utenti autenticati leggono, inseriscono
-- e aggiornano (le regole RLS sopra decidono quali righe); nessuno cancella.

grant select on diet_app.households, diet_app.household_members to authenticated;
grant select, insert, update on diet_app.participants, diet_app.recipes, diet_app.meals, diet_app.shopping_checks to authenticated;
grant usage on sequence diet_app.sync_rev to authenticated;
grant all on all tables in schema diet_app to service_role;
grant all on all sequences in schema diet_app to service_role;
grant all on all routines in schema diet_app to service_role;
