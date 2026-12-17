import { MEAL_SLOTS, emptyAppData, parseAppData, type AppData } from '@diet-app/nutrition';

/**
 * Le tabelle del database e il modo di passare da `AppData` alle loro righe e ritorno.
 * Ogni riga è piccola, così due dispositivi che cambiano cose diverse non si pestano i piedi.
 */
export const TABLES = ['participants', 'recipes', 'meals', 'shopping_checks', 'shopping_extras'] as const;
export type Table = (typeof TABLES)[number];

/** I campi di una riga come li vede il database, senza `household_id`, `rev`, `deleted`, `updated_at`. */
export type Row = Readonly<Record<string, unknown>>;

/** Tutte le righe, per tabella e chiave della riga. */
export type RowSet = Readonly<Record<Table, Readonly<Record<string, Row>>>>;

/** Colonne che identificano una riga dentro la famiglia (oltre a `household_id`). */
export const KEY_COLUMNS: Readonly<Record<Table, readonly string[]>> = {
  participants: ['id'],
  recipes: ['id'],
  meals: ['date', 'slot'],
  shopping_checks: ['week_start', 'item_key'],
  shopping_extras: ['week_start', 'id'],
};

export function rowKey(table: Table, row: Row): string {
  return KEY_COLUMNS[table].map((column) => String(row[column])).join('|');
}

export const emptyRowSet = (): RowSet => ({ participants: {}, recipes: {}, meals: {}, shopping_checks: {}, shopping_extras: {} });

/** Righe che rappresentano i dati. L'ordine dei partecipanti diventa `position`. */
export function toRows(data: AppData): RowSet {
  const participants: Record<string, Row> = {};
  data.participants.forEach((p, position) => {
    participants[p.id] = { id: p.id, name: p.name, tone: p.tone, usual_slots: p.usualSlots, position };
  });

  const recipes: Record<string, Row> = {};
  for (const r of data.recipes) {
    recipes[r.id] = { id: r.id, name: r.name, slots: r.slots, ingredients: r.ingredients, notes: r.notes, excluded_days: r.excludedDays };
  }

  const meals: Record<string, Row> = {};
  for (const [date, day] of Object.entries(data.meals)) {
    for (const slot of MEAL_SLOTS) {
      const meal = day[slot];
      // Un pasto può avere solo la descrizione; `null` tiene la colonna sempre presente.
      if (meal) meals[`${date}|${slot}`] = { date, slot, portions: meal.portions, description: meal.description ?? null };
    }
  }

  const checks: Record<string, Row> = {};
  for (const [week, keys] of Object.entries(data.checked)) {
    for (const key of keys) checks[`${week}|${key}`] = { week_start: week, item_key: key };
  }

  // L'ordine dei prodotti aggiunti a mano nella settimana diventa `position`.
  const extras: Record<string, Row> = {};
  for (const [week, items] of Object.entries(data.extras)) {
    items.forEach((e, position) => {
      extras[`${week}|${e.id}`] = { week_start: week, id: e.id, name: e.name, quantity: e.quantity, unit: e.unit, aisle: e.aisle, position };
    });
  }

  return { participants, recipes, meals, shopping_checks: checks, shopping_extras: extras };
}

/**
 * Dati dell'app dalle righe. Passa da `parseAppData`, quindi una riga malformata
 * arrivata dal database viene scartata invece di rompere l'app.
 */
export function fromRows(rows: RowSet): AppData {
  const participants = Object.values(rows.participants)
    .map((r) => ({ row: r, position: typeof r.position === 'number' ? r.position : 0 }))
    .sort((a, b) => a.position - b.position || String(a.row.id).localeCompare(String(b.row.id)))
    .map(({ row }) => ({ id: row.id, name: row.name, tone: row.tone, usualSlots: row.usual_slots }));

  const recipes = Object.values(rows.recipes)
    .map((row) => ({ id: row.id, name: row.name, slots: row.slots, ingredients: row.ingredients, notes: row.notes, excludedDays: row.excluded_days }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'it'));

  const meals: Record<string, Record<string, unknown>> = {};
  for (const row of Object.values(rows.meals)) {
    const date = String(row.date);
    (meals[date] ??= {})[String(row.slot)] = { portions: row.portions, description: typeof row.description === 'string' ? row.description : '' };
  }

  const checked: Record<string, string[]> = {};
  for (const row of Object.values(rows.shopping_checks)) (checked[String(row.week_start)] ??= []).push(String(row.item_key));
  for (const keys of Object.values(checked)) keys.sort();

  const extraRows: Record<string, Row[]> = {};
  for (const row of Object.values(rows.shopping_extras)) (extraRows[String(row.week_start)] ??= []).push(row);
  const extras: Record<string, unknown[]> = {};
  for (const [week, list] of Object.entries(extraRows)) {
    extras[week] = list
      .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0) || String(a.id).localeCompare(String(b.id)))
      .map((row) => ({ id: row.id, name: row.name, quantity: row.quantity, unit: row.unit, aisle: row.aisle }));
  }

  return parseAppData({ version: 1, participants, recipes, meals, checked, extras }) ?? emptyAppData();
}

/** JSON con le chiavi ordinate: due righe uguali danno la stessa stringa anche se Postgres riordina i jsonb. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export const sameRow = (a: Row | undefined, b: Row | undefined) => stableStringify(a) === stableStringify(b);
