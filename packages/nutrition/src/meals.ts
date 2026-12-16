/** Momenti della giornata in cui la dieta prevede un pasto, in ordine cronologico. */
export const MEAL_SLOTS = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'] as const;

export type MealSlot = (typeof MEAL_SLOTS)[number];

/** Nome di ciascun pasto, come lo legge l'utente. */
export const MEAL_SLOT_LABELS: Readonly<Record<MealSlot, string>> = {
  breakfast: 'Colazione',
  morningSnack: 'Metà mattina',
  lunch: 'Pranzo',
  afternoonSnack: 'Pomeriggio',
  dinner: 'Cena',
};
