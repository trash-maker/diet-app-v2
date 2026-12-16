import type { Portion } from './planner';

/** Per ogni persona, la ricetta che mangia in un pasto, o `null` se salta il pasto. */
export type Assignments = Record<string, string | null>;

export function portionsToAssignments(portions: readonly Portion[], participantIds: readonly string[]): Assignments {
  const assignments: Assignments = {};
  for (const id of participantIds) assignments[id] = null;
  for (const portion of portions) {
    for (const id of portion.participantIds) {
      if (id in assignments) assignments[id] = portion.recipeId;
    }
  }
  return assignments;
}

/** Per ogni persona, se il suo piatto è già in casa. */
export function portionsAtHome(portions: readonly Portion[], participantIds: readonly string[]): Record<string, boolean> {
  const atHome: Record<string, boolean> = {};
  for (const id of participantIds) atHome[id] = portions.some((p) => p.atHome === true && p.participantIds.includes(id));
  return atHome;
}

/**
 * Raggruppa chi mangia lo stesso piatto: ne esce un piatto per ricetta (due se per qualcuno
 * è già in casa e per altri no), con le persone nell'ordine dato.
 */
export function assignmentsToPortions(assignments: Assignments, participantOrder: readonly string[], atHome: Readonly<Record<string, boolean>> = {}): Portion[] {
  const portions: Portion[] = [];
  for (const id of participantOrder) {
    const recipeId = assignments[id];
    if (!recipeId) continue;
    const home = atHome[id] === true;
    const portion = portions.find((p) => p.recipeId === recipeId && (p.atHome === true) === home);
    if (portion) portion.participantIds.push(id);
    else portions.push(home ? { recipeId, participantIds: [id], atHome: true } : { recipeId, participantIds: [id] });
  }
  return portions;
}
