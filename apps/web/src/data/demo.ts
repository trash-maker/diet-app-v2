import { emptyAppData } from '@diet-app/nutrition';
import type { DataSource } from './data-source';
import { createLocalDataSource } from './local-data-source';
import { DEMO_DATA_KEY } from './session';

let demoSource: DataSource | null = null;

/** I dati della demo di questo browser (in localStorage). */
export const getDemoSource = (): DataSource => (demoSource ??= createLocalDataSource(DEMO_DATA_KEY));

/** Svuota la demo, ad esempio dopo averne portato i dati in un account. */
export function clearDemo(): void {
  getDemoSource().update(() => emptyAppData());
}
