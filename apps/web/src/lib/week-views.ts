import type { ViewTab } from '@/components/view-tabs';
import { routes } from '@/routes';

export type WeekView = 'week' | 'day' | 'shopping';

/** Schede per passare tra settimana, giorno e spesa restando sulla stessa settimana. */
export function weekViewTabs(current: WeekView, search: string): ViewTab[] {
  return [
    { to: routes.planning + search, label: 'Settimana', current: current === 'week' },
    { to: routes.planningDay + search, label: 'Giorno per persona', shortLabel: 'Giorno', current: current === 'day' },
    { to: routes.shopping + search, label: 'Lista della spesa', shortLabel: 'Spesa', current: current === 'shopping' },
  ];
}
