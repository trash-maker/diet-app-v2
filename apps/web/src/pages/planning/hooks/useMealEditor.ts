import { useCallback, useState } from 'react';
import {
  MEAL_SLOT_LABELS,
  allowedRecipes,
  availability,
  daysBetween,
  copyToAll,
  draftFromMeal,
  draftIssues,
  draftToPortions,
  eaters,
  hasIssues,
  lastServedBefore,
  matchRecipe,
  searchRecipes,
  setMeal,
  switchMode,
  weekdayOf,
  type AppData,
  type DraftIssue,
  type IsoDate,
  type MealDraft,
  type MealSlot,
  type Participant,
  type Recipe,
  type RecipeMatch,
} from '@diet-app/nutrition';
import { WEEKDAY_LONG, formatDayLong, formatPast } from '@/lib/dates';
import { routes } from '@/routes';
import type { MealEditorProps, RecipeOption } from '../components/meal-editor';
import type { PickerGroup, PickerRecipe, RecipePickerProps } from '../components/recipe-picker';

export interface EditingMeal {
  date: IsoDate;
  slot: MealSlot;
}

const names = (participants: readonly Participant[], ids: readonly string[]) =>
  participants
    .filter((p) => ids.includes(p.id))
    .map((p) => p.name)
    .join(' e ');

function issueText(issue: DraftIssue | undefined, participants: readonly Participant[], date: IsoDate, slot: MealSlot, who?: string): string | undefined {
  if (!issue) return undefined;
  if (issue.kind === 'missing') return who ? `Scegli la ricetta per ${who}.` : 'Scegli la ricetta.';
  if (issue.kind === 'wrongSlot') return `Questa ricetta non è prevista per ${MEAL_SLOT_LABELS[slot].toLocaleLowerCase('it')}.`;
  return `Non è ammessa di ${WEEKDAY_LONG[weekdayOf(date)]} per ${names(participants, issue.participantIds)}.`;
}

function optionsWith(recipes: readonly Recipe[], allowed: readonly Recipe[], current: string | null): RecipeOption[] {
  const options = allowed.map((r) => ({ id: r.id, name: r.name, allowed: true }));
  const selected = current && !allowed.some((r) => r.id === current) ? recipes.find((r) => r.id === current) : undefined;
  return selected ? [...options, { id: selected.id, name: selected.name, allowed: false }] : options;
}

/** Quante ricette usate di recente mostrare in cima, e fin dove guardare indietro. */
const RECENT_COUNT = 5;
const RECENT_DAYS = 14;

/** Una ricetta come riga dell'elenco, con evidenziato ciò che la ricerca ha trovato. */
function pickerRecipe(recipe: Recipe, match: RecipeMatch | null, last: string | undefined): PickerRecipe {
  const names = recipe.ingredients.map((i) => i.name);
  const row: PickerRecipe = { id: recipe.id, name: recipe.name, ingredients: names.join(', '), last };
  if (match?.in === 'name') return { ...row, nameRange: match.range };
  if (match?.in === 'ingredient') {
    // Il tratto è sul nome dell'ingrediente: lo si sposta sulla riga che li unisce tutti.
    const index = names.indexOf(match.ingredient);
    const offset = names.slice(0, index).reduce((sum, name) => sum + name.length + 2, 0);
    return { ...row, ingredientsRange: { start: match.range.start + offset, end: match.range.end + offset } };
  }
  return row;
}

const recipeCount = (count: number) => (count === 1 ? '1 ricetta ammessa' : `${count} ricette ammesse`);

/**
 * Stato della finestra che compone un pasto e dell'elenco ricette che si apre da lì.
 * Restituisce le props pronte per `MealEditor` e `RecipePicker`, o `null` se sono chiusi.
 */
export function useMealEditor(data: AppData, update: (change: (data: AppData) => AppData) => void) {
  const [editing, setEditing] = useState<EditingMeal | null>(null);
  const [draft, setDraft] = useState<MealDraft | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [picking, setPicking] = useState<{ participantId: string | null } | null>(null);
  const [query, setQuery] = useState('');
  const { participants, recipes } = data;

  const open = useCallback(
    (date: IsoDate, slot: MealSlot) => {
      setEditing({ date, slot });
      setDraft(draftFromMeal(data.meals[date]?.[slot], data.participants, slot));
      setSubmitted(false);
      setPicking(null);
    },
    [data.meals, data.participants],
  );

  const close = useCallback(() => {
    setEditing(null);
    setDraft(null);
    setPicking(null);
  }, []);

  if (!editing || !draft) return { open, editor: null, picker: null };

  const { date, slot } = editing;
  const weekday = weekdayOf(date);
  const eaterIds = eaters(draft, participants);
  const issues = draftIssues(draft, participants, recipes, weekday, slot);
  const change = (next: Partial<MealDraft>) => setDraft({ ...draft, ...next });
  const firstWithRecipe = participants.find((p) => draft.eats[p.id] && draft.perPerson[p.id]);
  const saved = data.meals[date]?.[slot];

  const editor: MealEditorProps = {
    title: MEAL_SLOT_LABELS[slot],
    eyebrow: formatDayLong(date),
    mode: draft.mode,
    shared: {
      recipeId: draft.shared,
      options: optionsWith(recipes, allowedRecipes(recipes, eaterIds, weekday, slot), draft.shared),
      hint: eaterIds.length ? `Solo le ricette ammesse di ${WEEKDAY_LONG[weekday]} per ${names(participants, eaterIds)}.` : 'Scegli chi mangia questo pasto.',
      atHome: draft.sharedAtHome,
      error: submitted ? issueText(issues.shared, participants, date, slot) : undefined,
    },
    description: draft.description,
    people: participants.map((p) => ({
      id: p.id,
      name: p.name,
      tone: p.tone,
      eats: Boolean(draft.eats[p.id]),
      recipeId: draft.perPerson[p.id] ?? null,
      options: optionsWith(recipes, allowedRecipes(recipes, [p.id], weekday, slot), draft.perPerson[p.id] ?? null),
      atHome: draft.atHome[p.id] === true,
      error: submitted ? issueText(issues.perPerson[p.id], participants, date, slot, p.name) : undefined,
    })),
    copyFrom: firstWithRecipe && eaterIds.length > 1 ? { id: firstWithRecipe.id, name: firstWithRecipe.name } : undefined,
    canClear: saved !== undefined,
    onModeChange: (mode) => setDraft(switchMode(draft, mode, participants)),
    onToggleEats: (id) => change({ eats: { ...draft.eats, [id]: !draft.eats[id] } }),
    onPickShared: (recipeId) => change({ shared: recipeId }),
    onPickPerson: (id, recipeId) => change({ perPerson: { ...draft.perPerson, [id]: recipeId } }),
    onSharedAtHomeChange: (atHome) => change({ sharedAtHome: atHome }),
    onPersonAtHomeChange: (id, atHome) => change({ atHome: { ...draft.atHome, [id]: atHome } }),
    onDescriptionChange: (description) => change({ description }),
    onBrowse: (participantId) => {
      setQuery('');
      setPicking({ participantId });
    },
    onCopyToAll: () => {
      if (firstWithRecipe) setDraft(copyToAll(draft, firstWithRecipe.id));
    },
    onClear: () => {
      update((d) => setMeal(d, date, slot, []));
      close();
    },
    onSave: () => {
      setSubmitted(true);
      if (hasIssues(issues)) return;
      update((d) => setMeal(d, date, slot, draftToPortions(draft, participants), draft.description));
      close();
    },
    onClose: close,
  };

  let picker: RecipePickerProps | null = null;
  if (picking) {
    const target = picking.participantId;
    const ids = target ? [target] : eaterIds;
    const searching = query.trim() !== '';
    const forSlot = recipes.filter((r) => r.slots.includes(slot) && (!searching || matchRecipe(r, query)));
    const blocked = forSlot.filter((r) => !availability(r, ids, weekday, slot).ok);
    const allowed = allowedRecipes(forSlot, ids, weekday, slot);
    const lastOf = new Map(allowed.map((r) => [r.id, lastServedBefore(data.meals, r.id, date)]));
    const lastLabel = (id: string) => {
      const last = lastOf.get(id);
      return last && daysBetween(last, date) <= RECENT_DAYS ? formatPast(last, date) : undefined;
    };
    const row = (recipe: Recipe, match: RecipeMatch | null = null) => pickerRecipe(recipe, match, lastLabel(recipe.id));

    let groups: PickerGroup[];
    let status: string | undefined;
    if (searching) {
      // Durante una ricerca contano solo i risultati: prima nel nome, poi negli ingredienti.
      const found = searchRecipes(allowed, query) ?? [];
      const byName = found.filter((m) => m.in === 'name');
      const byIngredient = found.filter((m) => m.in === 'ingredient');
      groups = [
        { label: `Nel nome · ${byName.length}`, recipes: byName.map((m) => row(m.recipe, m)) },
        { label: `Negli ingredienti · ${byIngredient.length}`, recipes: byIngredient.map((m) => row(m.recipe, m)) },
      ].filter((g) => g.recipes.length > 0);
      status = found.length > 0 ? `${recipeCount(found.length)} con “${query.trim()}”` : undefined;
    } else {
      // In cima le ricette servite di recente, dalla più recente; sotto tutte, in ordine alfabetico.
      const recent = allowed
        .filter((r) => lastLabel(r.id))
        .sort((a, b) => (lastOf.get(b.id) ?? '').localeCompare(lastOf.get(a.id) ?? ''))
        .slice(0, RECENT_COUNT);
      groups = recent.length
        ? [
            { label: 'Usate di recente', recipes: recent.map((r) => row(r)) },
            { label: `Tutte le ammesse · ${allowed.length}`, recipes: allowed.map((r) => row(r)) },
          ]
        : [{ label: `Ammesse · ${allowed.length}`, recipes: allowed.map((r) => row(r)) }];
      if (allowed.length === 0) groups = [];
    }

    picker = {
      eyebrow: `${MEAL_SLOT_LABELS[slot]} · ${formatDayLong(date)}`,
      title: target ? `Scegli la ricetta per ${names(participants, [target])}` : 'Scegli la ricetta per tutti',
      query,
      status,
      selectedId: target ? (draft.perPerson[target] ?? null) : draft.shared,
      groups,
      unavailable: blocked.map((r) => ({
        id: r.id,
        name: r.name,
        reason: `Non ammessa di ${WEEKDAY_LONG[weekday]} per ${names(participants, availability(r, ids, weekday, slot).blockedFor)}`,
      })),
      newRecipeTo: routes.recipeNew,
      onQueryChange: setQuery,
      onPick: (recipeId) => {
        if (target) change({ perPerson: { ...draft.perPerson, [target]: recipeId } });
        else change({ shared: recipeId });
        setPicking(null);
      },
      onBack: () => setPicking(null),
    };
  }

  return { open, editor, picker };
}
