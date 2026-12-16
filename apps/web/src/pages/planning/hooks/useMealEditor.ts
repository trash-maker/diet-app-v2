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
} from '@diet-app/nutrition';
import { WEEKDAY_LONG, formatDayLong, formatPast } from '@/lib/dates';
import { routes } from '@/routes';
import type { MealEditorProps, RecipeOption } from '../components/meal-editor';
import type { RecipePickerProps } from '../components/recipe-picker';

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

const matches = (recipe: Recipe, query: string) => {
  const q = query.trim().toLocaleLowerCase('it');
  return !q || recipe.name.toLocaleLowerCase('it').includes(q) || recipe.ingredients.some((i) => i.name.toLocaleLowerCase('it').includes(q));
};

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
    const forSlot = recipes.filter((r) => r.slots.includes(slot) && matches(r, query));
    const blocked = forSlot.filter((r) => !availability(r, ids, weekday, slot).ok);
    picker = {
      eyebrow: `${MEAL_SLOT_LABELS[slot]} · ${formatDayLong(date)}`,
      title: target ? `Scegli la ricetta per ${names(participants, [target])}` : 'Scegli la ricetta per tutti',
      query,
      selectedId: target ? (draft.perPerson[target] ?? null) : draft.shared,
      available: allowedRecipes(forSlot, ids, weekday, slot).map((r) => {
        const last = lastServedBefore(data.meals, r.id, date);
        return {
          id: r.id,
          name: r.name,
          ingredients: r.ingredients.map((i) => i.name).join(', '),
          last: last && daysBetween(last, date) <= 14 ? formatPast(last, date) : undefined,
        };
      }),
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
