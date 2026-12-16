import { MEAL_SLOTS, type MealSlot } from './meals';
import { AISLES, TONES, UNITS, type AppData, type DayMeals, type ExtraItem, type Ingredient, type Meal, type Participant, type Portion, type Recipe } from './planner';
import { WEEKDAYS, isIsoDate, type IsoDate, type Weekday } from './week';

export function emptyAppData(): AppData {
  return { version: 1, participants: [], recipes: [], meals: {}, checked: {}, extras: {} };
}

// --- Lettura di dati salvati: scarta ciò che non riconosce invece di fallire. ---

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T);
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter(isString) : []);
const slots = (value: unknown): MealSlot[] => (Array.isArray(value) ? MEAL_SLOTS.filter((slot) => value.includes(slot)) : []);
const weekdays = (value: unknown): Weekday[] => (Array.isArray(value) ? WEEKDAYS.filter((day) => value.includes(day)) : []);

function parseParticipant(value: unknown): Participant | null {
  if (!isObject(value) || !isString(value.id) || !isString(value.name)) return null;
  return { id: value.id, name: value.name, tone: oneOf(TONES, value.tone) ? value.tone : 'green', usualSlots: slots(value.usualSlots) };
}

function parseIngredient(value: unknown): Ingredient | null {
  if (!isObject(value) || !isString(value.name)) return null;
  const unit = oneOf(UNITS, value.unit) ? value.unit : 'g';
  const quantity = typeof value.quantity === 'number' && Number.isFinite(value.quantity) && unit !== 'qb' ? value.quantity : null;
  return { name: value.name, quantity, unit, aisle: oneOf(AISLES, value.aisle) ? value.aisle : 'pantry' };
}

function parseExtra(value: unknown): ExtraItem | null {
  if (!isObject(value) || !isString(value.id)) return null;
  const ingredient = parseIngredient(value);
  if (!ingredient || !ingredient.name.trim()) return null;
  const quantity = ingredient.quantity !== null && ingredient.quantity > 0 ? ingredient.quantity : null;
  return { id: value.id, ...ingredient, name: ingredient.name.trim(), quantity };
}

function parseRecipe(value: unknown): Recipe | null {
  if (!isObject(value) || !isString(value.id) || !isString(value.name)) return null;
  const excludedDays: Record<string, Weekday[]> = {};
  if (isObject(value.excludedDays)) {
    for (const [id, days] of Object.entries(value.excludedDays)) {
      const list = weekdays(days);
      if (list.length > 0) excludedDays[id] = list;
    }
  }
  return {
    id: value.id,
    name: value.name,
    slots: slots(value.slots),
    ingredients: Array.isArray(value.ingredients) ? value.ingredients.map(parseIngredient).filter((i): i is Ingredient => i !== null) : [],
    notes: isString(value.notes) ? value.notes : '',
    excludedDays,
  };
}

function parsePortions(value: unknown): Portion[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isObject)
    .filter((p) => isString(p.recipeId))
    .map((p) => ({ recipeId: p.recipeId as string, participantIds: strings(p.participantIds), ...(p.atHome === true ? { atHome: true } : {}) }));
}

function parseDay(value: unknown): DayMeals {
  const day: DayMeals = {};
  if (!isObject(value)) return day;
  for (const slot of MEAL_SLOTS) {
    const raw = value[slot];
    // Prima della descrizione un pasto era solo l'elenco dei suoi piatti.
    const meal = Array.isArray(raw) ? normalizeMeal(parsePortions(raw), '') : isObject(raw) ? normalizeMeal(parsePortions(raw.portions), isString(raw.description) ? raw.description : '') : null;
    if (meal) day[slot] = meal;
  }
  return day;
}

/**
 * Pasto da salvare: piatti senza persone scartati, descrizione senza spazi ai lati,
 * `atHome` solo se vero. `null` se non resta né un piatto né una descrizione.
 */
function normalizeMeal(portions: readonly Portion[], description: string): Meal | null {
  const kept = portions
    .filter((p) => p.participantIds.length > 0)
    .map((p) => ({ recipeId: p.recipeId, participantIds: [...p.participantIds], ...(p.atHome ? { atHome: true } : {}) }));
  const text = description.trim();
  if (kept.length === 0 && !text) return null;
  return text ? { portions: kept, description: text } : { portions: kept };
}

/** Dati dell'app da un valore letto (es. JSON salvato); `null` se non sono dati di questa app. */
export function parseAppData(raw: unknown): AppData | null {
  if (!isObject(raw) || raw.version !== 1) return null;
  const data = emptyAppData();
  if (Array.isArray(raw.participants)) data.participants = raw.participants.map(parseParticipant).filter((p): p is Participant => p !== null);
  if (Array.isArray(raw.recipes)) data.recipes = raw.recipes.map(parseRecipe).filter((r): r is Recipe => r !== null);
  if (isObject(raw.meals)) {
    for (const [date, day] of Object.entries(raw.meals)) {
      const parsed = parseDay(day);
      if (isIsoDate(date) && Object.keys(parsed).length > 0) data.meals[date] = parsed;
    }
  }
  if (isObject(raw.checked)) {
    for (const [week, keys] of Object.entries(raw.checked)) {
      if (isIsoDate(week)) data.checked[week] = strings(keys);
    }
  }
  if (isObject(raw.extras)) {
    for (const [week, items] of Object.entries(raw.extras)) {
      const list = Array.isArray(items) ? items.map(parseExtra).filter((e): e is ExtraItem => e !== null) : [];
      if (isIsoDate(week) && list.length > 0) data.extras[week] = list;
    }
  }
  return data;
}

// --- Modifiche: ogni funzione restituisce dati nuovi e lascia intatti quelli ricevuti. ---

/** Sostituisce un pasto; senza piatti né descrizione il pasto torna vuoto. */
export function setMeal(data: AppData, date: IsoDate, slot: MealSlot, portions: readonly Portion[], description = ''): AppData {
  const day: DayMeals = { ...data.meals[date] };
  const meal = normalizeMeal(portions, description);
  if (meal) day[slot] = meal;
  else delete day[slot];
  const meals = { ...data.meals };
  if (Object.keys(day).length > 0) meals[date] = day;
  else delete meals[date];
  return { ...data, meals };
}

/** Da chi copiare le ricette ammesse di una persona nuova. */
export type AllowedRecipesSource = { kind: 'all' } | { kind: 'none' } | { kind: 'copy'; participantId: string };

export function addParticipant(data: AppData, participant: Participant, source: AllowedRecipesSource): AppData {
  const recipes = data.recipes.map((recipe) => {
    const excludedDays = { ...recipe.excludedDays };
    if (source.kind === 'none') excludedDays[participant.id] = [...WEEKDAYS];
    if (source.kind === 'copy') {
      const copied = recipe.excludedDays[source.participantId];
      if (copied) excludedDays[participant.id] = [...copied];
    }
    return { ...recipe, excludedDays };
  });
  return { ...data, participants: [...data.participants, participant], recipes };
}

export function updateParticipant(data: AppData, participant: Participant): AppData {
  return { ...data, participants: data.participants.map((p) => (p.id === participant.id ? participant : p)) };
}

/** Rimuove una persona, i suoi giorni ammessi e i suoi posti nei pasti. */
export function removeParticipant(data: AppData, participantId: string): AppData {
  const recipes = data.recipes.map((recipe) => {
    const excludedDays = { ...recipe.excludedDays };
    delete excludedDays[participantId];
    return { ...recipe, excludedDays };
  });
  const without = { ...data, participants: data.participants.filter((p) => p.id !== participantId), recipes };
  return mapPortions(without, (p) => ({ ...p, participantIds: p.participantIds.filter((id) => id !== participantId) }));
}

/** Aggiunge la ricetta o sostituisce quella con lo stesso id. */
export function saveRecipe(data: AppData, recipe: Recipe): AppData {
  const exists = data.recipes.some((r) => r.id === recipe.id);
  return { ...data, recipes: exists ? data.recipes.map((r) => (r.id === recipe.id ? recipe : r)) : [...data.recipes, recipe] };
}

/** Rimuove la ricetta e i piatti pianificati con essa. */
export function removeRecipe(data: AppData, recipeId: string): AppData {
  const without = { ...data, recipes: data.recipes.filter((r) => r.id !== recipeId) };
  return mapPortions(without, (p) => (p.recipeId === recipeId ? null : p));
}

/** Segna o toglie un prodotto preso nella lista della spesa di una settimana. */
export function toggleChecked(data: AppData, weekStart: IsoDate, key: string): AppData {
  const current = data.checked[weekStart] ?? [];
  const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
  const checked = { ...data.checked };
  if (next.length > 0) checked[weekStart] = next;
  else delete checked[weekStart];
  return { ...data, checked };
}

export function clearChecked(data: AppData, weekStart: IsoDate): AppData {
  const checked = { ...data.checked };
  delete checked[weekStart];
  return { ...data, checked };
}

/** Chiave di un prodotto aggiunto a mano tra quelli presi: non si confonde con i prodotti dei pasti. */
export const extraKey = (id: string) => `extra:${id}`;

/**
 * Aggiunge un prodotto alla lista di una settimana. `index` e `checked` servono ad annullare
 * un'eliminazione: il prodotto torna al suo posto e, se era preso, resta preso.
 */
export function addExtra(data: AppData, weekStart: IsoDate, item: ExtraItem, options: { index?: number; checked?: boolean } = {}): AppData {
  const name = item.name.trim();
  if (!name) return data;
  const quantity = item.unit === 'qb' || item.quantity === null || !Number.isFinite(item.quantity) || item.quantity <= 0 ? null : item.quantity;
  const current = (data.extras[weekStart] ?? []).filter((e) => e.id !== item.id);
  const index = Math.min(Math.max(options.index ?? current.length, 0), current.length);
  const list = [...current.slice(0, index), { ...item, name, quantity }, ...current.slice(index)];
  const next = { ...data, extras: { ...data.extras, [weekStart]: list } };
  const key = extraKey(item.id);
  return options.checked && !(data.checked[weekStart] ?? []).includes(key) ? toggleChecked(next, weekStart, key) : next;
}

/** Elimina un prodotto aggiunto a mano, anche dai prodotti presi. */
export function removeExtra(data: AppData, weekStart: IsoDate, id: string): AppData {
  const list = (data.extras[weekStart] ?? []).filter((e) => e.id !== id);
  const extras = { ...data.extras };
  if (list.length > 0) extras[weekStart] = list;
  else delete extras[weekStart];
  const key = extraKey(id);
  const next = { ...data, extras };
  return (data.checked[weekStart] ?? []).includes(key) ? toggleChecked(next, weekStart, key) : next;
}

function mapPortions(data: AppData, map: (portion: Portion) => Portion | null): AppData {
  let result = data;
  for (const [date, day] of Object.entries(data.meals)) {
    for (const slot of MEAL_SLOTS) {
      const meal = day[slot];
      if (!meal) continue;
      const next = meal.portions.map(map).filter((p): p is Portion => p !== null && p.participantIds.length > 0);
      result = setMeal(result, date, slot, next, meal.description);
    }
  }
  return result;
}

/** Ultimo giorno prima di `before` in cui la ricetta è stata pianificata, o `null`. */
export function lastServedBefore(meals: Readonly<Record<IsoDate, DayMeals>>, recipeId: string, before: IsoDate): IsoDate | null {
  let last: IsoDate | null = null;
  for (const [date, day] of Object.entries(meals)) {
    if (date >= before || (last !== null && date <= last)) continue;
    if (MEAL_SLOTS.some((slot) => day[slot]?.portions.some((p) => p.recipeId === recipeId))) last = date;
  }
  return last;
}

/** Vero se non c'è niente: né persone, né ricette, né pasti. */
export function isEmptyAppData(data: AppData): boolean {
  return data.participants.length === 0 && data.recipes.length === 0 && Object.keys(data.meals).length === 0 && Object.keys(data.extras).length === 0;
}

/**
 * Aggiunge a `target` ciò che in `incoming` manca: persone e ricette con un id nuovo,
 * pasti di giorni e momenti ancora vuoti, prodotti aggiunti a mano con un id nuovo (in coda
 * a quelli della settimana), prodotti spuntati. Non sovrascrive nulla:
 * a parità di id o di pasto vince `target`. Serve per portare i dati della demo in un account.
 */
export function mergeAppData(target: AppData, incoming: AppData): AppData {
  const participantIds = new Set(target.participants.map((p) => p.id));
  const recipeIds = new Set(target.recipes.map((r) => r.id));

  const meals: Record<IsoDate, DayMeals> = { ...target.meals };
  for (const [date, day] of Object.entries(incoming.meals)) {
    const merged: DayMeals = { ...meals[date] };
    for (const slot of MEAL_SLOTS) {
      const meal = day[slot];
      if (!meal || merged[slot]) continue;
      const copy = normalizeMeal(meal.portions, meal.description ?? '');
      if (copy) merged[slot] = copy;
    }
    if (Object.keys(merged).length > 0) meals[date] = merged;
  }

  const checked: Record<IsoDate, string[]> = { ...target.checked };
  for (const [week, keys] of Object.entries(incoming.checked)) {
    const current = checked[week] ?? [];
    const added = keys.filter((key) => !current.includes(key));
    if (added.length > 0) checked[week] = [...current, ...added];
  }

  const extras: Record<IsoDate, ExtraItem[]> = { ...target.extras };
  for (const [week, items] of Object.entries(incoming.extras)) {
    const current = extras[week] ?? [];
    const added = items.filter((item) => !current.some((e) => e.id === item.id)).map((item) => ({ ...item }));
    if (added.length > 0) extras[week] = [...current, ...added];
  }

  return {
    ...target,
    participants: [...target.participants, ...incoming.participants.filter((p) => !participantIds.has(p.id))],
    recipes: [...target.recipes, ...incoming.recipes.filter((r) => !recipeIds.has(r.id))],
    meals,
    checked,
    extras,
  };
}
