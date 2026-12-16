/** Data di calendario nel formato `AAAA-MM-GG`, senza ora né fuso orario. */
export type IsoDate = string;

/** Giorno della settimana a partire dal lunedì: 0 = lunedì, 6 = domenica. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (value: number) => String(value).padStart(2, '0');

/** Data locale di un `Date`, come `AAAA-MM-GG`. */
export function toIsoDate(date: Date): IsoDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Vero se la stringa è una data di calendario esistente nel formato `AAAA-MM-GG`. */
export function isIsoDate(value: string): boolean {
  const match = ISO_PATTERN.exec(value);
  if (!match) return false;
  const date = parseIsoDate(value);
  return toIsoDate(date) === value;
}

/** `Date` a mezzogiorno locale della data: mezzogiorno evita salti dovuti all'ora legale. */
export function parseIsoDate(iso: IsoDate): Date {
  const match = ISO_PATTERN.exec(iso);
  if (!match) throw new RangeError(`Data non valida: ${iso}`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** Giorno della settimana della data, con il lunedì come primo giorno. */
export function weekdayOf(iso: IsoDate): Weekday {
  return ((parseIsoDate(iso).getDay() + 6) % 7) as Weekday;
}

/** Lunedì della settimana che contiene la data. */
export function startOfWeek(iso: IsoDate): IsoDate {
  return addDays(iso, -weekdayOf(iso));
}

/** I sette giorni della settimana che inizia da `weekStart`. */
export function weekDates(weekStart: IsoDate): IsoDate[] {
  return WEEKDAYS.map((day) => addDays(weekStart, day));
}

/** Giorni da `from` a `to` (negativo se `to` viene prima). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((parseIsoDate(to).getTime() - parseIsoDate(from).getTime()) / 86_400_000);
}
