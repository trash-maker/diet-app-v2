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

/**
 * Raggruppa per ricetta chi mangia lo stesso piatto: ne esce un piatto per ricetta,
 * con le persone nell'ordine dato.
 */
export function assignmentsToPortions(assignments: Assignments, participantOrder: readonly string[]): Portion[] {
  const portions: Portion[] = [];
  for (const id of participantOrder) {
    const recipeId = assignments[id];
    if (!recipeId) continue;
    const portion = portions.find((p) => p.recipeId === recipeId);
    if (portion) portion.participantIds.push(id);
    else portions.push({ recipeId, participantIds: [id] });
  }
  return portions;
}
