import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AISLE_LABELS,
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  formatQuantity,
  removeRecipe,
  saveRecipe,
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
import { recipeEditPath, routes } from '@/routes';
import { useTheme } from '@/theme';
import { RecipeDetail } from './components/recipe-detail';
import { RecipeList } from './components/recipe-list';
import styles from './RecipesPage.module.css';

const SLOT_OPTIONS = MEAL_SLOTS.map((slot) => ({ slot, label: MEAL_SLOT_LABELS[slot] }));

const matches = (recipe: Recipe, query: string) => {
  const q = query.trim().toLocaleLowerCase('it');
  return !q || recipe.name.toLocaleLowerCase('it').includes(q) || recipe.ingredients.some((i) => i.name.toLocaleLowerCase('it').includes(q));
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
  const visible = sorted.filter((r) => matches(r, query) && (!slot || r.slots.includes(slot)));
  const requested = params.get('ricetta');
  const selected = sorted.find((r) => r.id === requested) ?? (narrow ? undefined : visible[0]);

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
      items={visible.map((r) => ({ id: r.id, name: r.name, meals: r.slots.map((s) => MEAL_SLOT_LABELS[s]).join(' · ') }))}
      selectedId={selected?.id ?? null}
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
