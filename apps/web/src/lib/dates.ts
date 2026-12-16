import { addDays, daysBetween, parseIsoDate, startOfWeek, toIsoDate, type IsoDate } from '@diet-app/nutrition';

/** Data di oggi nel fuso del browser. */
export const todayIso = (): IsoDate => toIsoDate(new Date());

const dayMonth = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });
const weekdayLong = new Intl.DateTimeFormat('it-IT', { weekday: 'long' });
const weekdayShort = new Intl.DateTimeFormat('it-IT', { weekday: 'short' });

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('it') + text.slice(1);

/** "14 – 20 dicembre", o "28 dicembre – 3 gennaio" a cavallo di due mesi. */
export function formatWeekRange(weekStart: IsoDate): string {
  const first = parseIsoDate(weekStart);
  const last = parseIsoDate(addDays(weekStart, 6));
  if (first.getMonth() === last.getMonth()) return `${first.getDate()} – ${dayMonth.format(last)}`;
  return `${dayMonth.format(first)} – ${dayMonth.format(last)}`;
}

/** "Settimana corrente", "Prossima settimana"… rispetto a oggi. */
export function weekTitle(weekStart: IsoDate, today: IsoDate): string {
  const offset = Math.round(daysBetween(startOfWeek(today), weekStart) / 7);
  if (offset === 0) return 'Settimana corrente';
  if (offset === 1) return 'Prossima settimana';
  if (offset === -1) return 'Settimana scorsa';
  return offset > 0 ? `Tra ${offset} settimane` : `${-offset} settimane fa`;
}

/** "Mercoledì 16 dicembre". */
export const formatDayLong = (iso: IsoDate) => capitalize(`${weekdayLong.format(parseIsoDate(iso))} ${dayMonth.format(parseIsoDate(iso))}`);

/** "Mercoledì". */
export const formatWeekday = (iso: IsoDate) => capitalize(weekdayLong.format(parseIsoDate(iso)));

/** "Mer". */
export const formatWeekdayShort = (iso: IsoDate) => capitalize(weekdayShort.format(parseIsoDate(iso)).replace('.', ''));

/** Numero del giorno nel mese. */
export const dayOfMonth = (iso: IsoDate) => parseIsoDate(iso).getDate();

/** Nome breve dei giorni della settimana, dal lunedì. */
export const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'] as const;
export const WEEKDAY_LONG = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'] as const;

/** "Oggi", "Ieri", "3 giorni fa", "Lunedì 7 dicembre" per date passate più lontane. */
export function formatPast(date: IsoDate, today: IsoDate): string {
  const days = daysBetween(date, today);
  if (days === 0) return 'Oggi';
  if (days === 1) return 'Ieri';
  if (days > 1 && days < 7) return `${days} giorni fa`;
  return formatDayLong(date);
}
