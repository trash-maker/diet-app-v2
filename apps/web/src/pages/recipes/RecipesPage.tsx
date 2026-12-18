import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AISLE_LABELS,
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  formatQuantity,
  removeRecipe,
  saveRecipe,
  searchRecipes,
  setAllDays,
  toggleAllowedDay,
  type MealSlot,
  type Recipe,
} from '@diet-app/nutrition';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { createSampleData, useAppData } from '@/data';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { todayIso } from '@/lib/dates';
import { recipeEditPath, recipeNewPath, routes } from '@/routes';
import { useTheme } from '@/theme';
import { RecipeDetail } from './components/recipe-detail';
import { RecipeList, type RecipeListItem } from './components/recipe-list';
import styles from './RecipesPage.module.css';

const SLOT_OPTIONS = MEAL_SLOTS.map((slot) => ({ slot, label: MEAL_SLOT_LABELS[slot] }));

const mealsOf = (recipe: Recipe) => recipe.slots.map((s) => MEAL_SLOT_LABELS[s]).join(' · ');

/** Nome per una ricetta nuova a partire da ciò che si è cercato: "risotto" → "Risotto". */
const asName = (query: string) => {
  const name = query.trim();
  return name.charAt(0).toLocaleUpperCase('it') + name.slice(1);
};

/** Ricettario: elenco con ricerca, scheda della ricetta e giorni ammessi per persona. */
export function RecipesPage() {
  const { theme, setTheme } = useTheme();
  const { data, update, saveFailed } = useAppData();
  const narrow = useMediaQuery('(max-width: 760px)');
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState<MealSlot | null>(null);

  const sorted = [...data.recipes].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const inSlot = (recipe: Recipe) => !slot || recipe.slots.includes(slot);
  // Con una ricerca: prima le ricette con la parola nel nome, poi quelle che l'hanno negli ingredienti.
  const results = searchRecipes(sorted, query);
  const items: RecipeListItem[] = results
    ? results
        .filter((m) => inSlot(m.recipe))
        .map((m) => ({
          id: m.recipe.id,
          name: m.recipe.name,
          meals: mealsOf(m.recipe),
          ...(m.in === 'name' ? { nameRange: m.range } : { ingredient: { name: m.ingredient, range: m.range } }),
        }))
    : sorted.filter(inSlot).map((r) => ({ id: r.id, name: r.name, meals: mealsOf(r) }));
  const requested = params.get('ricetta');
  const first = sorted.find((r) => r.id === items[0]?.id);
  const selected = sorted.find((r) => r.id === requested) ?? (narrow ? undefined : first);

  const changeRecipe = (change: (recipe: Recipe) => Recipe) => {
    if (!selected) return;
    update((d) => saveRecipe(d, change(selected)));
  };

  const remove = () => {
    if (!selected) return;
    if (!window.confirm(`Eliminare “${selected.name}”? Spariscono anche i piatti già pianificati con questa ricetta.`)) return;
    update((d) => removeRecipe(d, selected.id));
    setParams({});
  };

  const list = (
    <RecipeList
      query={query}
      slot={slot}
      slotOptions={SLOT_OPTIONS}
      items={items}
      selectedId={selected?.id ?? null}
      createTo={query.trim() ? recipeNewPath(asName(query)) : undefined}
      onQueryChange={setQuery}
      onSlotChange={setSlot}
      onSelect={(id) => setParams({ ricetta: id })}
    />
  );

  const detail = selected && (
    <RecipeDetail
      key={selected.id}
      name={selected.name}
      meals={selected.slots.map((s) => MEAL_SLOT_LABELS[s])}
      ingredients={selected.ingredients.map((i) => ({ name: i.name, quantity: formatQuantity(i.quantity, i.unit), aisle: AISLE_LABELS[i.aisle] }))}
      notes={selected.notes}
      participants={data.participants}
      excludedDays={selected.excludedDays}
      editTo={recipeEditPath(selected.id)}
      backTo={narrow ? routes.recipes : undefined}
      onToggleDay={(participantId, day) => changeRecipe((r) => toggleAllowedDay(r, participantId, day))}
      onSetAllDays={(participantId, allowed) => changeRecipe((r) => setAllDays(r, participantId, allowed))}
      onDelete={remove}
    />
  );

  return (
    <AppShell active="recipes" theme={theme} onThemeChange={setTheme} saveFailed={saveFailed}>
      <div className={styles.head}>
        <h1>Ricette</h1>
        <Link to={routes.recipeNew} className="btn btnPrimary">
          + Nuova ricetta
        </Link>
      </div>
      {data.recipes.length === 0 ? (
        <EmptyState
          title="Ancora nessuna ricetta"
          actions={
            <>
              <Link to={routes.recipeNew} className="btn btnPrimary">
                Scrivi la prima ricetta
              </Link>
              {data.participants.length === 0 && (
                <button type="button" className="btn" onClick={() => update(() => createSampleData(todayIso()))}>
                  Prova con i dati d’esempio
                </button>
              )}
            </>
          }
        >
          <p>Per ogni ricetta indichi ingredienti per porzione, pasti in cui servirla e giorni in cui ciascuno può mangiarla.</p>
        </EmptyState>
      ) : narrow ? (
        (detail ?? list)
      ) : (
        <div className={styles.layout}>
          <div className={styles.side}>{list}</div>
          <div className={styles.main}>{detail}</div>
        </div>
      )}
    </AppShell>
  );
}
