-- Prodotti aggiunti a mano alla lista della spesa di una settimana, oltre a quelli dei pasti.
-- Quando sono presi, stanno in shopping_checks con item_key = 'extra:<id>'.
create table diet_app.shopping_extras (
  household_id uuid not null references diet_app.households (id) on delete cascade,
  -- lunedì della settimana della lista
  week_start date not null,
  id text not null,
  name text not null default '',
  -- null per "quanto basta"
  quantity numeric,
  unit text not null default 'pz',
  aisle text not null default 'pantry',
  -- ordine in cui sono stati aggiunti nella settimana
  position integer not null default 0,
  deleted boolean not null default false,
  rev bigint not null default nextval('diet_app.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (household_id, week_start, id)
);

create index shopping_extras_rev on diet_app.shopping_extras (household_id, rev);

create trigger touch before insert or update on diet_app.shopping_extras for each row execute function diet_app.touch_sync_row();

alter table diet_app.shopping_extras enable row level security;

create policy "i membri leggono" on diet_app.shopping_extras
  for select to authenticated using (diet_app.is_household_member(household_id));
create policy "i membri inseriscono" on diet_app.shopping_extras
  for insert to authenticated with check (diet_app.is_household_member(household_id));
create policy "i membri aggiornano" on diet_app.shopping_extras
  for update to authenticated using (diet_app.is_household_member(household_id)) with check (diet_app.is_household_member(household_id));

grant select, insert, update on diet_app.shopping_extras to authenticated;
grant all on diet_app.shopping_extras to service_role;
