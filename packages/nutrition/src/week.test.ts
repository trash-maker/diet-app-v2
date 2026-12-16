import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isIsoDate, startOfWeek, weekDates, weekdayOf } from './week';

describe('settimana', () => {
  it('parte dal lunedì', () => {
    expect(startOfWeek('2026-12-16')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-14')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14');
    expect(weekdayOf('2026-12-20')).toBe(6);
  });

  it('attraversa mesi, anni e ora legale', () => {
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(weekDates('2026-03-23')).toEqual([
      '2026-03-23',
      '2026-03-24',
      '2026-03-25',
      '2026-03-26',
      '2026-03-27',
      '2026-03-28',
      '2026-03-29',
    ]);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });

  it('riconosce le date valide', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('16/12/2026')).toBe(false);
  });
});
