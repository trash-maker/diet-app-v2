import { describe, expect, it } from 'vitest';
import {
  AISLES,
  AISLE_LABELS,
  addExtra,
  addParticipant,
  allowedRecipes,
  assignmentsToPortions,
  atHomePortions,
  availability,
  buildShoppingList,
  clearChecked,
  countAllowedRecipes,
  emptyAppData,
  formatQuantity,
  isEmptyAppData,
  lastServedBefore,
  mergeAppData,
  parseAppData,
  removeExtra,
  portionsToAssignments,
  removeParticipant,
  removeRecipe,
  saveRecipe,
  setAllDays,
  setMeal,
  toggleAllowedDay,
  toggleChecked,
  toAisle,
  type AppData,
  type Recipe,
} from './index';

const recipe = (id: string, name: string, extra: Partial<Recipe> = {}): Recipe => ({
  id,
  name,
  slots: ['lunch', 'dinner'],
  ingredients: [],
  notes: '',
  excludedDays: {},
  ...extra,
});

const pasta = recipe('pasta', 'Pasta e ceci', {
  ingredients: [
    { name: 'Pasta integrale', quantity: 70, unit: 'g', aisle: 'pantry' },
    { name: 'Rosmarino', quantity: null, unit: 'qb', aisle: 'produce' },
  ],
  excludedDays: { anna: [5, 6] },
});
const salmon = recipe('salmon', 'Salmone e patate', {
  slots: ['dinner'],
  ingredients: [
    { name: 'pasta integrale ', quantity: 30, unit: 'g', aisle: 'pantry' },
    { name: 'Salmone', quantity: 150, unit: 'g', aisle: 'fish' },
  ],
});

const base = (): AppData => ({
  ...emptyAppData(),
  participants: [
    { id: 'anna', name: 'Anna', tone: 'green', usualSlots: ['lunch', 'dinner'] },
    { id: 'marco', name: 'Marco', tone: 'blue', usualSlots: ['lunch'] },
  ],
  recipes: [pasta, salmon],
});

describe('ricette ammesse', () => {
  it('controlla pasto e giorni per ogni persona', () => {
    expect(availability(pasta, ['anna', 'marco'], 5, 'lunch')).toEqual({ ok: false, wrongSlot: false, blockedFor: ['anna'] });
    expect(availability(salmon, ['anna'], 0, 'lunch').wrongSlot).toBe(true);
    expect(allowedRecipes([salmon, pasta], ['anna'], 0, 'dinner').map((r) => r.name)).toEqual(['Pasta e ceci', 'Salmone e patate']);
    expect(allowedRecipes([salmon, pasta], ['anna'], 6, 'dinner').map((r) => r.id)).toEqual(['salmon']);
  });

  it('ammette ed esclude giorni', () => {
    expect(toggleAllowedDay(pasta, 'anna', 5).excludedDays).toEqual({ anna: [6] });
    expect(toggleAllowedDay(pasta, 'marco', 2).excludedDays).toEqual({ anna: [5, 6], marco: [2] });
    expect(setAllDays(pasta, 'anna', true).excludedDays).toEqual({});
    expect(countAllowedRecipes([setAllDays(pasta, 'marco', false), salmon], 'marco')).toBe(1);
  });
});

describe('piatti per persona', () => {
  it('raggruppa chi mangia la stessa ricetta', () => {
    const portions = assignmentsToPortions({ anna: 'pasta', marco: 'salmon', luca: 'pasta', giulia: null }, ['anna', 'marco', 'luca', 'giulia']);
    expect(portions).toEqual([
      { recipeId: 'pasta', participantIds: ['anna', 'luca'] },
      { recipeId: 'salmon', participantIds: ['marco'] },
    ]);
    expect(portionsToAssignments(portions, ['anna', 'marco', 'luca', 'giulia'])).toEqual({ anna: 'pasta', marco: 'salmon', luca: 'pasta', giulia: null });
  });
});

describe('lista della spesa', () => {
  it('moltiplica per le persone e somma tra ricette', () => {
    let data = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna', 'marco'] }]);
    data = setMeal(data, '2026-12-15', 'dinner', [{ recipeId: 'salmon', participantIds: ['anna'] }]);
    data = setMeal(data, '2026-12-21', 'dinner', [{ recipeId: 'salmon', participantIds: ['anna'] }]);
    const groups = buildShoppingList(data.meals, ['2026-12-14', '2026-12-15'], data.recipes);
    // Nell'ordine dei reparti: Pesce, Dispensa e spezie, Frutta e verdura.
    expect(groups.map((g) => g.aisle)).toEqual(['fish', 'pantry', 'produce']);
    expect(groups[1]?.items).toEqual([
      { key: 'pasta integrale|g', name: 'Pasta integrale', unit: 'g', quantity: 170, aisle: 'pantry', recipes: ['Pasta e ceci', 'Salmone e patate'] },
    ]);
    expect(groups[2]?.items[0]?.quantity).toBeNull();
  });

  it('arrotonda per eccesso i pezzi, solo sul totale della settimana', () => {
    const pancake = recipe('pancake', 'Pancake', {
      slots: ['breakfast'],
      ingredients: [
        { name: 'Banana', quantity: 0.5, unit: 'pz', aisle: 'produce' },
        { name: 'Uova', quantity: 1, unit: 'pz', aisle: 'milkEggs' },
        { name: 'Farina', quantity: 12.5, unit: 'g', aisle: 'pantry' },
      ],
    });
    let data: AppData = { ...base(), recipes: [pancake] };
    data = setMeal(data, '2026-12-14', 'breakfast', [{ recipeId: 'pancake', participantIds: ['anna', 'marco', 'luca'] }]);
    data = setMeal(data, '2026-12-15', 'breakfast', [{ recipeId: 'pancake', participantIds: ['anna', 'marco'] }]);
    const items = buildShoppingList(data.meals, ['2026-12-14', '2026-12-15'], data.recipes).flatMap((g) => g.items);
    const quantity = (name: string) => items.find((item) => item.name === name)?.quantity;
    // 0,5 × 5 porzioni = 2,5 → 3 banane: si somma prima, poi si arrotonda.
    expect(quantity('Banana')).toBe(3);
    expect(quantity('Uova')).toBe(5);
    // Le altre unità restano esatte.
    expect(quantity('Farina')).toBe(62.5);
  });

  it('non conta i piatti già in casa e li elenca a parte', () => {
    let data = setMeal(base(), '2026-12-14', 'lunch', [
      { recipeId: 'pasta', participantIds: ['anna'] },
      { recipeId: 'pasta', participantIds: ['marco'], atHome: true },
    ]);
    data = setMeal(data, '2026-12-15', 'dinner', [{ recipeId: 'salmon', participantIds: ['anna'], atHome: true }]);
    const dates = ['2026-12-14', '2026-12-15'];
    const items = buildShoppingList(data.meals, dates, data.recipes).flatMap((g) => g.items);
    expect(items.find((i) => i.name === 'Pasta integrale')?.quantity).toBe(70);
    expect(items.some((i) => i.recipes.includes('Salmone e patate'))).toBe(false);
    expect(atHomePortions(data.meals, dates)).toEqual([
      { date: '2026-12-14', slot: 'lunch', recipeId: 'pasta', participantIds: ['marco'], split: true },
      { date: '2026-12-15', slot: 'dinner', recipeId: 'salmon', participantIds: ['anna'], split: false },
    ]);
  });

  it('formatta le quantità', () => {
    expect(formatQuantity(1500, 'g')).toBe('1,5 kg');
    expect(formatQuantity(250, 'ml')).toBe('250 ml');
    expect(formatQuantity(1, 'cucchiai')).toBe('1 cucchiaio');
    expect(formatQuantity(null, 'qb')).toBe('q.b.');
  });
});

describe('dati dell’app', () => {
  it('svuota i pasti senza piatti', () => {
    const data = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    expect(setMeal(data, '2026-12-14', 'lunch', []).meals).toEqual({});
  });

  it('un pasto può avere solo la descrizione; la descrizione resta togliendo i piatti', () => {
    const data = setMeal(base(), '2026-12-14', 'dinner', [], '  Cena fuori ');
    expect(data.meals['2026-12-14']?.dinner).toEqual({ portions: [], description: 'Cena fuori' });
    const withDish = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'] }], 'Avanzo');
    expect(removeRecipe(withDish, 'pasta').meals['2026-12-14']?.lunch).toEqual({ portions: [], description: 'Avanzo' });
    expect(setMeal(data, '2026-12-14', 'dinner', [], '   ').meals).toEqual({});
  });

  it('togliendo una persona la toglie anche dai piatti e dai giorni ammessi', () => {
    let data = setMeal(base(), '2026-12-14', 'lunch', [
      { recipeId: 'pasta', participantIds: ['anna'] },
      { recipeId: 'salmon', participantIds: ['marco'] },
    ]);
    data = removeParticipant(data, 'anna');
    expect(data.meals['2026-12-14']?.lunch).toEqual({ portions: [{ recipeId: 'salmon', participantIds: ['marco'] }] });
    expect(data.recipes[0]?.excludedDays).toEqual({});
  });

  it('togliendo una ricetta toglie i suoi piatti', () => {
    const data = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna', 'marco'] }]);
    expect(removeRecipe(data, 'pasta').meals).toEqual({});
    expect(saveRecipe(data, { ...salmon, name: 'Salmone' }).recipes.map((r) => r.name)).toEqual(['Pasta e ceci', 'Salmone']);
  });

  it('una persona nuova può copiare i giorni ammessi di un’altra', () => {
    const luca = { id: 'luca', name: 'Luca', tone: 'amber' as const, usualSlots: [] };
    expect(addParticipant(base(), luca, { kind: 'copy', participantId: 'anna' }).recipes[0]?.excludedDays.luca).toEqual([5, 6]);
    expect(addParticipant(base(), luca, { kind: 'none' }).recipes[1]?.excludedDays.luca).toHaveLength(7);
  });

  it('segna i prodotti presi per settimana', () => {
    const data = toggleChecked(emptyAppData(), '2026-12-14', 'mele|g');
    expect(data.checked).toEqual({ '2026-12-14': ['mele|g'] });
    expect(toggleChecked(data, '2026-12-14', 'mele|g').checked).toEqual({});
    expect(clearChecked(data, '2026-12-14').checked).toEqual({});
  });

  it('trova l’ultima volta che una ricetta è stata pianificata', () => {
    let data = setMeal(base(), '2026-12-10', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    data = setMeal(data, '2026-12-12', 'dinner', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    data = setMeal(data, '2026-12-16', 'dinner', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    expect(lastServedBefore(data.meals, 'pasta', '2026-12-16')).toBe('2026-12-12');
    expect(lastServedBefore(data.meals, 'salmon', '2026-12-16')).toBeNull();
  });

  it('rilegge i pasti salvati prima della descrizione (solo l’elenco dei piatti)', () => {
    const old = { version: 1, meals: { '2026-12-14': { lunch: [{ recipeId: 'pasta', participantIds: ['anna'], atHome: 'sì' }] } } };
    expect(parseAppData(old)?.meals).toEqual({ '2026-12-14': { lunch: { portions: [{ recipeId: 'pasta', participantIds: ['anna'] }] } } });
  });

  it('rilegge i dati salvati scartando ciò che non riconosce', () => {
    const data = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    expect(parseAppData(JSON.parse(JSON.stringify(data)))).toEqual(data);
    expect(parseAppData({ version: 2 })).toBeNull();
    const full = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'], atHome: true }], 'Avanzo');
    expect(parseAppData(JSON.parse(JSON.stringify(full)))).toEqual(full);
    expect(parseAppData({ version: 1, participants: [{ id: 1 }], meals: { ieri: {} } })).toEqual(emptyAppData());
  });
});

describe('prodotti aggiunti a mano', () => {
  const coffee = { id: 'c1', name: ' Caffè ', quantity: 250, unit: 'g' as const, aisle: 'pantry' as const };
  const salt = { id: 's1', name: 'Sale', quantity: 5, unit: 'qb' as const, aisle: 'pantry' as const };

  it('valgono per la loro settimana: nome senza spazi, nessuna quantità con q.b.', () => {
    let data = addExtra(emptyAppData(), '2026-12-14', coffee);
    data = addExtra(data, '2026-12-14', salt);
    expect(data.extras).toEqual({
      '2026-12-14': [
        { id: 'c1', name: 'Caffè', quantity: 250, unit: 'g', aisle: 'pantry' },
        { id: 's1', name: 'Sale', quantity: null, unit: 'qb', aisle: 'pantry' },
      ],
    });
    expect(addExtra(emptyAppData(), '2026-12-14', { ...coffee, name: '  ' })).toEqual(emptyAppData());
  });

  it('restano righe a sé nella lista, dopo i prodotti dei pasti del reparto', () => {
    let data = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    data = addExtra(data, '2026-12-14', { ...coffee, name: 'Pasta integrale', quantity: 500 });
    const groups = buildShoppingList(data.meals, ['2026-12-14'], data.recipes, data.extras['2026-12-14']);
    expect(groups.find((g) => g.aisle === 'pantry')?.items).toEqual([
      { key: 'pasta integrale|g', name: 'Pasta integrale', unit: 'g', quantity: 70, aisle: 'pantry', recipes: ['Pasta e ceci'] },
      { key: 'extra:c1', name: 'Pasta integrale', unit: 'g', quantity: 500, aisle: 'pantry', recipes: [], extraId: 'c1' },
    ]);
    expect(buildShoppingList({}, [], [], [coffee]).map((g) => g.aisle)).toEqual(['pantry']);
  });

  it('si eliminano anche dai presi e l’annullamento li rimette al loro posto', () => {
    let data = addExtra(emptyAppData(), '2026-12-14', coffee);
    data = addExtra(data, '2026-12-14', salt);
    data = toggleChecked(data, '2026-12-14', 'extra:c1');
    const removed = removeExtra(data, '2026-12-14', 'c1');
    expect(removed.extras['2026-12-14']?.map((e) => e.id)).toEqual(['s1']);
    expect(removed.checked).toEqual({});
    const restored = addExtra(removed, '2026-12-14', data.extras['2026-12-14']![0]!, { index: 0, checked: true });
    expect(restored).toEqual(data);
    expect(removeExtra(removeExtra(data, '2026-12-14', 's1'), '2026-12-14', 'c1').extras).toEqual({});
  });

  it('si rileggono dai dati salvati, scartando quelli senza nome o id', () => {
    const data = addExtra(addExtra(emptyAppData(), '2026-12-14', coffee), '2026-12-14', salt);
    expect(parseAppData(JSON.parse(JSON.stringify(data)))).toEqual(data);
    const raw = { version: 1, extras: { '2026-12-14': [{ id: 'x', name: '' }, { name: 'Pane' }, { id: 'p', name: 'Pane', quantity: -1, unit: 'pz', aisle: 'pantry' }], ieri: [coffee] } };
    expect(parseAppData(raw)?.extras).toEqual({ '2026-12-14': [{ id: 'p', name: 'Pane', quantity: null, unit: 'pz', aisle: 'pantry' }] });
  });
});

describe('unione dei dati (dalla demo all’account)', () => {
  it('aggiunge solo ciò che manca e non sovrascrive', () => {
    let account = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'salmon', participantIds: ['anna'] }]);
    account = toggleChecked(account, '2026-12-14', 'salmone|g');
    let demo: AppData = {
      ...base(),
      participants: [{ id: 'anna', name: 'Anna (demo)', tone: 'pink', usualSlots: [] }, { id: 'zoe', name: 'Zoe', tone: 'violet', usualSlots: ['dinner'] }],
      recipes: [{ ...pasta, name: 'Pasta (demo)' }, recipe('soup', 'Zuppa')],
    };
    demo = setMeal(demo, '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['zoe'] }]);
    demo = setMeal(demo, '2026-12-14', 'dinner', [{ recipeId: 'soup', participantIds: ['zoe'], atHome: true }], 'Avanzo');
    demo = setMeal(demo, '2026-12-15', 'dinner', [], 'Cena fuori');
    demo = toggleChecked(toggleChecked(demo, '2026-12-14', 'salmone|g'), '2026-12-14', 'zuppa|g');

    const merged = mergeAppData(account, demo);
    expect(merged.participants.map((p) => p.name)).toEqual([...account.participants.map((p) => p.name), 'Zoe']);
    expect(merged.recipes.find((r) => r.id === 'pasta')?.name).toBe('Pasta e ceci');
    expect(merged.recipes.map((r) => r.id)).toContain('soup');
    // Il pranzo dell'account resta; la cena, vuota, arriva dalla demo.
    expect(merged.meals['2026-12-14']).toEqual({
      lunch: { portions: [{ recipeId: 'salmon', participantIds: ['anna'] }] },
      dinner: { portions: [{ recipeId: 'soup', participantIds: ['zoe'], atHome: true }], description: 'Avanzo' },
    });
    expect(merged.meals['2026-12-15']).toEqual({ dinner: { portions: [], description: 'Cena fuori' } });
    expect(merged.checked['2026-12-14']).toEqual(['salmone|g', 'zuppa|g']);
  });

  it('porta i prodotti aggiunti a mano che mancano, in coda a quelli della settimana', () => {
    const item = (id: string, name: string) => ({ id, name, quantity: 1, unit: 'pz' as const, aisle: 'pantry' as const });
    const account = addExtra(emptyAppData(), '2026-12-14', item('pane', 'Pane'));
    let demo = addExtra(emptyAppData(), '2026-12-14', item('pane', 'Pane (demo)'));
    demo = addExtra(addExtra(demo, '2026-12-14', item('caffe', 'Caffè')), '2026-12-21', item('sale', 'Sale'));
    const merged = mergeAppData(account, demo);
    expect(merged.extras['2026-12-14']?.map((e) => e.name)).toEqual(['Pane', 'Caffè']);
    expect(merged.extras['2026-12-21']?.map((e) => e.name)).toEqual(['Sale']);
    expect(isEmptyAppData(addExtra(emptyAppData(), '2026-12-14', item('pane', 'Pane')))).toBe(false);
  });

  it('in un account vuoto porta tutto', () => {
    const demo = setMeal(base(), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'] }]);
    expect(isEmptyAppData(emptyAppData())).toBe(true);
    expect(isEmptyAppData(demo)).toBe(false);
    expect(mergeAppData(emptyAppData(), demo)).toEqual(demo);
  });
});

describe('reparti', () => {
  it('sono quindici, ognuno col suo nome, nell’ordine della spesa', () => {
    expect(AISLES).toHaveLength(15);
    expect(AISLES.map((a) => AISLE_LABELS[a])).toEqual([
      'Biscotti',
      'Carne',
      'Panificati',
      'Colazione',
      'Preparati per dolci',
      'Latte e uova',
      'Banco frigo',
      'Pesce',
      'Salumi e gastronomia',
      'Dispensa e spezie',
      'Pasta e riso',
      'Frutta e verdura',
      'Cereali e legumi',
      'Etnico',
      'Surgelati',
    ]);
  });

  it('converte i reparti di prima e scarta quelli sconosciuti', () => {
    expect(toAisle('meatFish')).toBe('meat');
    expect(toAisle('dairy')).toBe('chilled');
    expect(toAisle('produce')).toBe('produce');
    expect(toAisle('fish')).toBe('fish');
    expect(toAisle('boh')).toBe('pantry');
    expect(toAisle(undefined)).toBe('pantry');
  });

  it('i dati salvati con i reparti di prima si leggono con quelli nuovi', () => {
    const saved = {
      ...emptyAppData(),
      recipes: [{ id: 'r', name: 'Uova e salmone', slots: ['dinner'], ingredients: [{ name: 'Uova', quantity: 2, unit: 'pz', aisle: 'dairy' }, { name: 'Salmone', quantity: 100, unit: 'g', aisle: 'meatFish' }] }],
      extras: { '2026-12-21': [{ id: 'e', name: 'Latte', quantity: 1, unit: 'pz', aisle: 'dairy' }] },
    };
    const data = parseAppData(saved);
    expect(data?.recipes[0]?.ingredients.map((i) => i.aisle)).toEqual(['chilled', 'meat']);
    expect(data?.extras['2026-12-21']?.[0]?.aisle).toBe('chilled');
  });

  it('una demo salvata con i reparti di prima entra nell’account con quelli nuovi', () => {
    const oldDemo = parseAppData({
      ...emptyAppData(),
      recipes: [{ id: 'r', name: 'Salmone', slots: ['dinner'], ingredients: [{ name: 'Salmone', quantity: 100, unit: 'g', aisle: 'meatFish' }] }],
      extras: { '2026-12-21': [{ id: 'e', name: 'Yogurt', quantity: 1, unit: 'pz', aisle: 'dairy' }] },
    });
    if (!oldDemo) throw new Error('demo non valida');
    const merged = mergeAppData(emptyAppData(), oldDemo);
    expect(merged.recipes[0]?.ingredients[0]?.aisle).toBe('meat');
    expect(merged.extras['2026-12-21']?.[0]?.aisle).toBe('chilled');
  });
});
