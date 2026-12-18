import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MEAL_SLOTS, MEAL_SLOT_LABELS, WEEKDAYS, saveRecipe } from '@diet-app/nutrition';
import { AllowedDaysMatrix } from '@/components/allowed-days-matrix';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { newId, useAppData } from '@/data';
import { recipePath, routes } from '@/routes';
import { useTheme } from '@/theme';
import { IngredientRows } from './components/ingredient-rows';
import { SlotPicker } from './components/slot-picker';
import { useRecipeDraft } from './hooks/useRecipeDraft';
import { isValid, recipeFromDraft, validateDraft } from './lib/draft';
import styles from './RecipeFormPage.module.css';

const SLOT_OPTIONS = MEAL_SLOTS.map((slot) => ({ slot, label: MEAL_SLOT_LABELS[slot] }));

/** Nuova ricetta o modifica di una esistente (`/ricette/:id/modifica`). */
export function RecipeFormPage() {
  const { theme, setTheme } = useTheme();
  const { data, saveFailed } = useAppData();
  const { id } = useParams();
  const recipe = id ? data.recipes.find((r) => r.id === id) : undefined;

  return (
    <AppShell active="recipes" theme={theme} onThemeChange={setTheme} saveFailed={saveFailed}>
      {id && !recipe ? (
        <EmptyState
          title="Ricetta non trovata"
          actions={
            <Link to={routes.recipes} className="btn">
              Torna alle ricette
            </Link>
          }
        >
          <p>Forse è stata eliminata.</p>
        </EmptyState>
      ) : (
        <RecipeForm key={recipe?.id ?? 'new'} recipeId={recipe?.id} />
      )}
    </AppShell>
  );
}

function RecipeForm({ recipeId }: { recipeId?: string }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data, update } = useAppData();
  const recipe = data.recipes.find((r) => r.id === recipeId);
  const form = useRecipeDraft(recipe, data.recipes, params.get('nome') ?? '');
  const [submitted, setSubmitted] = useState(false);
  const { draft } = form;
  const errors = validateDraft(draft);
  const shown = submitted ? errors : { ingredients: {} };

  const filledRows = draft.ingredients.filter((row) => row.name.trim()).length;
  const allowed = data.participants.reduce((sum, p) => sum + WEEKDAYS.length - (draft.excludedDays[p.id]?.length ?? 0), 0);
  const backTo = recipe ? recipePath(recipe.id) : routes.recipes;

  const save = () => {
    setSubmitted(true);
    if (!isValid(errors)) return;
    const saved = recipeFromDraft(draft, recipe?.id ?? newId());
    update((d) => saveRecipe(d, saved));
    navigate(recipePath(saved.id));
  };

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className={styles.title}>
        <Link to={backTo} className="btnLink">
          ← {recipe ? recipe.name : 'Ricette'}
        </Link>
        <h1>{recipe ? `Modifica: ${recipe.name}` : 'Nuova ricetta'}</h1>
      </div>

      <section className={`card ${styles.section}`} aria-labelledby="sec-info">
        <h2 id="sec-info" className={styles.heading}>
          Informazioni
        </h2>
        <label className="field">
          Nome della ricetta
          <input
            className="input"
            value={draft.name}
            placeholder="Es. Pasta e ceci"
            aria-invalid={shown.name ? true : undefined}
            aria-describedby={shown.name ? 'name-error' : undefined}
            onChange={(e) => form.setName(e.target.value)}
          />
          {shown.name && (
            <span id="name-error" role="alert" className="error">
              {shown.name}
            </span>
          )}
        </label>
        <SlotPicker options={SLOT_OPTIONS} value={draft.slots} error={shown.slots} onToggle={form.toggleSlot} />
      </section>

      <section className={`card ${styles.section}`} aria-labelledby="sec-ingredients">
        <div>
          <h2 id="sec-ingredients" className={styles.heading}>
            Ingredienti <span className={styles.aside}>· per una porzione</span>
          </h2>
          <p className="hint">Il reparto decide dove compare l’ingrediente nella lista della spesa.</p>
        </div>
        <IngredientRows
          rows={draft.ingredients}
          suggestions={form.knownNames}
          errors={shown.ingredients}
          onChange={form.changeIngredient}
          onAdd={form.addIngredient}
          onRemove={form.removeIngredient}
        />
      </section>

      <section className={`card ${styles.section}`} aria-labelledby="sec-days">
        <div>
          <h2 id="sec-days" className={styles.heading}>
            Giorni ammessi per partecipante
          </h2>
          <p className="hint">Tocca un giorno per ammetterlo o escluderlo. Una ricetta nuova parte ammessa tutti i giorni per tutti.</p>
        </div>
        {data.participants.length === 0 ? (
          <p className="hint">
            Non ci sono ancora partecipanti: <Link to={routes.participants}>aggiungili</Link> per scegliere i giorni.
          </p>
        ) : (
          <AllowedDaysMatrix participants={data.participants} excludedDays={draft.excludedDays} onToggle={form.toggleDay} onSetAll={form.setDays} />
        )}
      </section>

      <section className={`card ${styles.section}`} aria-labelledby="sec-notes">
        <h2 id="sec-notes" className={styles.heading}>
          Preparazione <span className={styles.aside}>· facoltativa</span>
        </h2>
        <label className="field">
          Note per chi cucina
          <textarea className="input" rows={3} value={draft.notes} placeholder="Es. Cuoci la pasta nel sugo di ceci." onChange={(e) => form.setNotes(e.target.value)} />
        </label>
      </section>

      <div className={styles.bar}>
        <span role="status" className={styles.summary}>
          {filledRows === 1 ? '1 ingrediente' : `${filledRows} ingredienti`} · {draft.slots.length === 1 ? '1 pasto' : `${draft.slots.length} pasti`}
          {data.participants.length > 0 && ` · ${allowed} di ${data.participants.length * 7} giorni ammessi`}
        </span>
        <Link to={backTo} className="btn">
          Annulla
        </Link>
        <button type="submit" className="btn btnPrimary">
          Salva ricetta
        </button>
      </div>
    </form>
  );
}
