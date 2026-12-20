import {
  MEAL_SLOTS,
  addDays,
  addExtra,
  emptyAppData,
  setMeal,
  startOfWeek,
  type Aisle,
  type AppData,
  type Ingredient,
  type IsoDate,
  type MealSlot,
  type Recipe,
  type Unit,
  type Weekday,
} from '@diet-app/nutrition';

type Row = [name: string, quantity: number | null, unit: Unit, aisle: Aisle];

const ing = (rows: Row[]): Ingredient[] => rows.map(([name, quantity, unit, aisle]) => ({ name, quantity, unit, aisle }));

const recipe = (id: string, name: string, slots: MealSlot[], rows: Row[], excludedDays: Record<string, Weekday[]> = {}, notes = ''): Recipe => ({
  id,
  name,
  slots,
  ingredients: ing(rows),
  notes,
  excludedDays,
});

const RECIPES: Recipe[] = [
  recipe('yogurt-avena', 'Yogurt e avena', ['breakfast', 'afternoonSnack'], [
    ['Yogurt greco', 150, 'g', 'chilled'],
    ['Fiocchi d’avena', 40, 'g', 'breakfast'],
    ['Miele', 1, 'cucchiai', 'breakfast'],
  ]),
  recipe('pancake', 'Pancake proteici', ['breakfast'], [
    ['Albumi', 100, 'ml', 'milkEggs'],
    ['Farina d’avena', 40, 'g', 'baking'],
    ['Banana', 0.5, 'pz', 'produce'],
  ], { anna: [0, 1, 2, 3, 4, 5, 6] }),
  recipe('latte-cereali', 'Latte e cereali', ['breakfast'], [
    ['Latte parzialmente scremato', 200, 'ml', 'milkEggs'],
    ['Cereali integrali', 40, 'g', 'breakfast'],
  ]),
  recipe('mela', 'Mela', ['morningSnack', 'afternoonSnack'], [['Mele', 1, 'pz', 'produce']]),
  recipe('frutta-secca', 'Frutta secca', ['morningSnack', 'afternoonSnack'], [['Mandorle', 25, 'g', 'produce']]),
  recipe('hummus-carote', 'Hummus e carote', ['morningSnack', 'afternoonSnack'], [
    ['Ceci lessati', 80, 'g', 'grainsLegumes'],
    ['Tahina', 10, 'g', 'ethnic'],
    ['Carote', 150, 'g', 'produce'],
  ]),
  recipe('pasta-ceci', 'Pasta e ceci', ['lunch', 'dinner'], [
    ['Pasta integrale', 70, 'g', 'pastaRice'],
    ['Ceci lessati', 120, 'g', 'grainsLegumes'],
    ['Passata di pomodoro', 80, 'g', 'pantry'],
    ['Olio extravergine', 10, 'ml', 'pantry'],
    ['Rosmarino', null, 'qb', 'produce'],
  ], { anna: [5, 6] }, 'Cuoci la pasta nel sugo di ceci e aggiungi il rosmarino a fine cottura.'),
  recipe('insalata-farro', 'Insalata di farro', ['lunch'], [
    ['Farro', 80, 'g', 'grainsLegumes'],
    ['Pomodorini', 100, 'g', 'produce'],
    ['Feta', 40, 'g', 'chilled'],
    ['Olio extravergine', 10, 'ml', 'pantry'],
  ], { luca: [1, 3] }),
  recipe('riso-pollo', 'Riso basmati e pollo', ['lunch', 'dinner'], [
    ['Riso basmati', 80, 'g', 'pastaRice'],
    ['Petto di pollo', 150, 'g', 'meat'],
    ['Zucchine', 150, 'g', 'produce'],
  ]),
  recipe('salmone-patate', 'Salmone e patate', ['dinner'], [
    ['Salmone', 150, 'g', 'fish'],
    ['Patate', 200, 'g', 'produce'],
    ['Olio extravergine', 10, 'ml', 'pantry'],
    ['Limone', 0.5, 'pz', 'produce'],
  ], { marco: [4] }),
  recipe('frittata-zucchine', 'Frittata di zucchine', ['dinner'], [
    ['Uova', 2, 'pz', 'milkEggs'],
    ['Zucchine', 200, 'g', 'produce'],
    ['Parmigiano', 10, 'g', 'chilled'],
  ]),
  recipe('merluzzo-verdure', 'Merluzzo e verdure', ['dinner'], [
    ['Merluzzo', 150, 'g', 'fish'],
    ['Verdure miste surgelate', 200, 'g', 'frozen'],
  ]),
  recipe('pizza', 'Pizza margherita', ['dinner'], [
    ['Impasto per pizza', 1, 'pz', 'chilled'],
    ['Mozzarella', 80, 'g', 'chilled'],
    ['Passata di pomodoro', 60, 'g', 'pantry'],
  ], { anna: [0, 1, 2, 3, 4] }),
];

type Plan = Partial<Record<MealSlot, [recipeId: string, people: string[], atHome?: 'in casa'][]>>;
const ALL = ['anna', 'marco', 'luca'];
const AL = ['anna', 'luca'];

/** Una settimana tipo: per ogni giorno, i piatti di ogni pasto. */
const WEEK: Plan[] = [
  { breakfast: [['yogurt-avena', ALL]], morningSnack: [['mela', AL]], lunch: [['pasta-ceci', ALL]], afternoonSnack: [['frutta-secca', ALL]], dinner: [['salmone-patate', ALL]] },
  { breakfast: [['latte-cereali', ALL]], morningSnack: [['frutta-secca', AL]], lunch: [['insalata-farro', ['anna', 'marco']], ['riso-pollo', ['luca']]], dinner: [['frittata-zucchine', ALL]] },
  { breakfast: [['yogurt-avena', ['anna']], ['pancake', ['marco']], ['latte-cereali', ['luca']]], morningSnack: [['mela', AL]], lunch: [['insalata-farro', ['anna', 'marco']], ['pasta-ceci', ['luca']]], afternoonSnack: [['hummus-carote', AL]], dinner: [['riso-pollo', ['anna', 'marco']], ['pasta-ceci', ['luca'], 'in casa']] },
  { breakfast: [['yogurt-avena', ALL]], lunch: [['pasta-ceci', ALL]], afternoonSnack: [['mela', ALL]], dinner: [['merluzzo-verdure', ALL]] },
  { breakfast: [['latte-cereali', ALL]], morningSnack: [['mela', AL]], lunch: [['riso-pollo', ALL]], dinner: [['frittata-zucchine', ALL]] },
  { breakfast: [['pancake', ['marco', 'luca']], ['yogurt-avena', ['anna']]], lunch: [['riso-pollo', ALL]], dinner: [['pizza', ALL]] },
  { breakfast: [['latte-cereali', ALL]], lunch: [['insalata-farro', ['anna', 'marco']], ['riso-pollo', ['luca']]], dinner: [['salmone-patate', ALL]] },
];

/** Descrizioni d'esempio, per giorno della settimana (0 = lunedì). */
const DESCRIPTIONS: Partial<Record<number, Partial<Record<MealSlot, string>>>> = {
  2: { lunch: 'Doppia dose di pasta e ceci per Luca: metà per stasera', dinner: 'La pasta e ceci di Luca è l’avanzo del pranzo' },
  5: { dinner: 'Pizza fatta in casa tutti insieme' },
};

/** Dati d'esempio: tre persone, qualche ricetta e la settimana di `today` già pianificata. */
export function createSampleData(today: IsoDate): AppData {
  let data: AppData = {
    ...emptyAppData(),
    participants: [
      { id: 'anna', name: 'Anna', tone: 'green', usualSlots: [...MEAL_SLOTS] },
      { id: 'marco', name: 'Marco', tone: 'blue', usualSlots: ['breakfast', 'lunch', 'afternoonSnack', 'dinner'] },
      { id: 'luca', name: 'Luca', tone: 'amber', usualSlots: [...MEAL_SLOTS] },
    ],
    recipes: RECIPES,
  };
  const monday = startOfWeek(today);
  WEEK.forEach((plan, day) => {
    for (const slot of MEAL_SLOTS) {
      const portions = (plan[slot] ?? []).map(([recipeId, people, home]) => ({ recipeId, participantIds: people, ...(home ? { atHome: true } : {}) }));
      if (portions.length > 0) data = setMeal(data, addDays(monday, day), slot, portions, DESCRIPTIONS[day]?.[slot]);
    }
  });
  // Un prodotto che non viene dai pasti, per mostrare che se ne possono aggiungere.
  return addExtra(data, monday, { id: 'caffe', name: 'Caffè', quantity: 250, unit: 'g', aisle: 'breakfast' });
}
