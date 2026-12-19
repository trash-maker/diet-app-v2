-- Reparti della spesa: da 5 a 15.
-- Due reparti di prima non esistono più e passano a quello che ne prende il posto:
--   meatFish (Carne e pesce)            → meat (Carne)
--   dairy    (Latte, uova e latticini)  → chilled (Banco frigo)
-- produce, pantry e frozen restano con lo stesso codice (pantry ora si chiama "Dispensa e spezie").
-- L'app converte da sola anche i dati che legge: questa migrazione tiene allineato il database.
-- Il trigger touch aggiorna rev, così gli altri dispositivi scaricano le righe cambiate.
-- Si può rieseguire: la seconda volta non trova più niente da cambiare.

create or replace function pg_temp.new_aisle(aisle text) returns text
language sql immutable
as $$ select case aisle when 'meatFish' then 'meat' when 'dairy' then 'chilled' else aisle end $$;

update diet_app.recipes r
set ingredients = (
  select coalesce(
    jsonb_agg(
      case when i ? 'aisle' then jsonb_set(i, '{aisle}', to_jsonb(pg_temp.new_aisle(i ->> 'aisle'))) else i end
      order by n
    ),
    '[]'::jsonb
  )
  from jsonb_array_elements(r.ingredients) with ordinality as t (i, n)
)
where jsonb_typeof(r.ingredients) = 'array'
  and exists (select 1 from jsonb_array_elements(r.ingredients) i where i ->> 'aisle' in ('meatFish', 'dairy'));

update diet_app.shopping_extras
set aisle = pg_temp.new_aisle(aisle)
where aisle in ('meatFish', 'dairy');
