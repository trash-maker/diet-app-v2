import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addDays, isIsoDate, startOfWeek, type IsoDate } from '@diet-app/nutrition';
import { todayIso } from '@/lib/dates';

/**
 * Settimana e giorno scelti, letti dall'indirizzo (`?settimana=…&giorno=…`)
 * così che si possano condividere e restino passando da una vista all'altra.
 */
export function useWeekParams() {
  const [params, setParams] = useSearchParams();
  const today = todayIso();
  const weekParam = params.get('settimana');
  const dayParam = params.get('giorno');

  const { weekStart, day } = useMemo(() => {
    const validDay = dayParam && isIsoDate(dayParam) ? dayParam : null;
    const start = weekParam && isIsoDate(weekParam) ? startOfWeek(weekParam) : startOfWeek(validDay ?? today);
    const fallback = startOfWeek(today) === start ? today : start;
    return { weekStart: start, day: validDay && startOfWeek(validDay) === start ? validDay : fallback };
  }, [weekParam, dayParam, today]);

  const isCurrentWeek = weekStart === startOfWeek(today);

  const selectDay = useCallback((iso: IsoDate) => setParams({ settimana: startOfWeek(iso), giorno: iso }), [setParams]);

  const goToWeek = useCallback(
    (offset: number) => setParams({ settimana: addDays(weekStart, 7 * offset), giorno: addDays(day, 7 * offset) }),
    [setParams, weekStart, day],
  );

  const goToToday = useCallback(() => setParams({}), [setParams]);

  /** Parametri da riportare nei collegamenti tra le viste della stessa settimana. */
  const search = isCurrentWeek && day === today ? '' : `?settimana=${weekStart}&giorno=${day}`;

  return { today, weekStart, day, isCurrentWeek, search, selectDay, goToWeek, goToToday };
}
