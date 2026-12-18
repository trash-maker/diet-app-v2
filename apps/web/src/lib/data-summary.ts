import type { AppData } from '@diet-app/nutrition';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Quanti dati ci sono, in parole: "3 persone, 13 ricette e 7 giorni pianificati"; "" se nulla. */
export function describeData(data: AppData): string {
  const parts = [
    data.participants.length && count(data.participants.length, 'persona', 'persone'),
    data.recipes.length && count(data.recipes.length, 'ricetta', 'ricette'),
    Object.keys(data.meals).length && count(Object.keys(data.meals).length, 'giorno pianificato', 'giorni pianificati'),
  ].filter((part): part is string => Boolean(part));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}` : (parts[0] ?? '');
}
