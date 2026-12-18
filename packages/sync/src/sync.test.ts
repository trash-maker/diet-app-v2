import { describe, expect, it } from 'vitest';
import { addExtra, addParticipant, emptyAppData, removeExtra, removeRecipe, saveRecipe, setMeal, toggleChecked, type AppData, type Recipe } from '@diet-app/nutrition';
import { SyncEngine, diffRows, emptySnapshot, enqueue, acknowledge, fromRows, stableStringify, toRows, type SyncSnapshot } from './index';
import { MemoryRemote } from './test-remote';

const pasta: Recipe = {
  id: 'pasta',
  name: 'Pasta e ceci',
  slots: ['lunch', 'dinner'],
  ingredients: [{ name: 'Pasta', quantity: 70, unit: 'g', aisle: 'pantry' }],
  notes: '',
  excludedDays: { anna: [5, 6] },
};
const salmone: Recipe = { ...pasta, id: 'salmone', name: 'Salmone', excludedDays: {} };

function sample(): AppData {
  let data = emptyAppData();
  data = addParticipant(data, { id: 'anna', name: 'Anna', tone: 'green', usualSlots: ['lunch'] }, { kind: 'all' });
  data = addParticipant(data, { id: 'marco', name: 'Marco', tone: 'blue', usualSlots: ['lunch', 'dinner'] }, { kind: 'all' });
  data = saveRecipe(saveRecipe(data, pasta), salmone);
  data = setMeal(data, '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna', 'marco'] }]);
  data = addExtra(data, '2026-12-14', { id: 'caffe', name: 'Caffè', quantity: 250, unit: 'g', aisle: 'pantry' });
  return toggleChecked(data, '2026-12-14', 'pasta|g');
}

function device(remote: MemoryRemote, initial: SyncSnapshot | null = null) {
  const saved: SyncSnapshot[] = [];
  const engine = new SyncEngine({ remote, initial, save: (s) => (saved.push(s), true), now: () => 42 });
  return { engine, saved };
}

describe('righe', () => {
  it('andata e ritorno tra AppData e righe', () => {
    const data = sample();
    expect(fromRows(toRows(data))).toEqual(data);
  });

  it('confronta i jsonb senza badare all’ordine delle chiavi', () => {
    expect(stableStringify({ b: 1, a: [{ y: 2, x: 1 }] })).toBe(stableStringify({ a: [{ x: 1, y: 2 }], b: 1 }));
  });

  it('una modifica tocca solo le righe cambiate', () => {
    const before = sample();
    const after = setMeal(before, '2026-12-15', 'dinner', [{ recipeId: 'salmone', participantIds: ['marco'] }]);
    const changes = diffRows(toRows(before), toRows(after), 1);
    expect(changes.map((c) => `${c.table}:${c.key}`)).toEqual(['meals:2026-12-15|dinner']);
  });

  it('la coda tiene l’ultima modifica di ogni riga e non perde quelle arrivate durante l’invio', () => {
    const first = diffRows(toRows(emptyAppData()), toRows(sample()), 1);
    let outbox = enqueue({}, first);
    const sent = Object.values(outbox);
    const newer = { ...sent[0]!, seq: 99 };
    outbox = enqueue(outbox, [newer]);
    outbox = acknowledge(outbox, sent);
    expect(Object.values(outbox)).toEqual([newer]);
  });
});

describe('motore di sincronizzazione', () => {
  it('porta le modifiche da un dispositivo all’altro', async () => {
    const remote = new MemoryRemote();
    const a = device(remote).engine;
    const b = device(remote).engine;
    a.update(sample);
    expect(a.getPendingCount()).toBeGreaterThan(0);
    await a.sync();
    expect(a.getPendingCount()).toBe(0);
    expect(a.getStatus()).toEqual({ syncing: false, error: null, lastSyncedAt: 42 });
    await b.sync();
    expect(b.getData()).toEqual(a.getData());

    // Le cancellazioni arrivano anche loro: via la ricetta e i suoi pasti.
    b.update((d) => removeRecipe(d, 'pasta'));
    await b.sync();
    await a.sync();
    expect(a.getData().recipes.map((r) => r.id)).toEqual(['salmone']);
    expect(a.getData().meals).toEqual({});
  });

  it('offline tiene la coda e riprova', async () => {
    const remote = new MemoryRemote();
    const { engine } = device(remote);
    remote.offline = true;
    engine.update(sample);
    await engine.sync();
    expect(engine.getStatus().error).toBe('offline');
    expect(engine.getData()).toEqual(fromRows(toRows(sample())));
    remote.offline = false;
    await engine.sync();
    expect(engine.getStatus().error).toBeNull();
    expect(engine.getPendingCount()).toBe(0);
  });

  it('una modifica fatta durante l’invio resta in coda', async () => {
    const remote = new MemoryRemote();
    const { engine } = device(remote);
    engine.update(sample);
    let open!: () => void;
    remote.gate = new Promise((resolve) => (open = resolve));
    const running = engine.sync();
    engine.update((d) => setMeal(d, '2026-12-14', 'lunch', [{ recipeId: 'salmone', participantIds: ['anna'] }]));
    open();
    await running;
    // Il pranzo con il salmone non è stato inviato: è ancora in coda e non viene sovrascritto dal vecchio.
    expect(engine.getData().meals['2026-12-14']?.lunch).toEqual({ portions: [{ recipeId: 'salmone', participantIds: ['anna'] }] });
    remote.gate = null;
    await engine.sync();
    expect(engine.getPendingCount()).toBe(0);
    expect([...remote.tables.meals.values()].map((r) => r.row.portions)).toEqual([[{ recipeId: 'salmone', participantIds: ['anna'] }]]);
  });

  it('ultima scrittura vince, riga per riga', async () => {
    const remote = new MemoryRemote();
    const a = device(remote).engine;
    const b = device(remote).engine;
    a.update(sample);
    await a.sync();
    await b.sync();
    // Offline entrambi cambiano il pranzo; Anna cambia anche la cena: righe diverse non si toccano.
    a.update((d) => setMeal(setMeal(d, '2026-12-14', 'lunch', [{ recipeId: 'salmone', participantIds: ['anna', 'marco'] }]), '2026-12-14', 'dinner', [{ recipeId: 'pasta', participantIds: ['anna'] }]));
    b.update((d) => setMeal(d, '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['marco'] }]));
    await a.sync();
    await b.sync();
    await a.sync();
    expect(a.getData()).toEqual(b.getData());
    expect(a.getData().meals['2026-12-14']).toEqual({
      lunch: { portions: [{ recipeId: 'pasta', participantIds: ['marco'] }] },
      dinner: { portions: [{ recipeId: 'pasta', participantIds: ['anna'] }] },
    });
  });

  it('le righe scaricate non generano modifiche finte', async () => {
    const remote = new MemoryRemote();
    device(remote).engine.update(sample);
    const a = device(remote).engine;
    a.update(sample);
    await a.sync();
    const b = device(remote).engine;
    await b.sync({ full: true });
    b.update((d) => d);
    expect(b.getPendingCount()).toBe(0);
  });

  it('riparte dallo stato salvato, coda compresa', async () => {
    const remote = new MemoryRemote();
    remote.offline = true;
    const first = device(remote);
    first.engine.update(sample);
    const restored = device(remote, first.saved.at(-1) ?? emptySnapshot()).engine;
    expect(restored.getData()).toEqual(first.engine.getData());
    expect(restored.getPendingCount()).toBe(first.engine.getPendingCount());
    remote.offline = false;
    await restored.sync();
    expect(restored.getPendingCount()).toBe(0);
  });

  it('scarica a pagine', async () => {
    const remote = new MemoryRemote();
    const a = new SyncEngine({ remote, save: () => true, pageSize: 2 });
    a.update(sample);
    await a.sync();
    const b = new SyncEngine({ remote, save: () => true, pageSize: 2 });
    await b.sync();
    expect(b.getData()).toEqual(a.getData());
  });

  it('descrizione e piatti già in casa viaggiano con il pasto', async () => {
    const remote = new MemoryRemote();
    const a = device(remote).engine;
    a.update(sample);
    a.update((d) => setMeal(setMeal(d, '2026-12-15', 'dinner', [], 'Cena fuori'), '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'], atHome: true }], 'Avanzo'));
    await a.sync();
    const row = [...remote.tables.meals.values()].find((r) => r.row.date === '2026-12-15')?.row;
    expect(row).toMatchObject({ portions: [], description: 'Cena fuori' });
    const b = device(remote).engine;
    await b.sync();
    expect(b.getData().meals['2026-12-14']?.lunch).toEqual({ portions: [{ recipeId: 'pasta', participantIds: ['anna'], atHome: true }], description: 'Avanzo' });
    expect(b.getData().meals['2026-12-15']?.dinner).toEqual({ portions: [], description: 'Cena fuori' });
    // Togliere la descrizione la toglie anche sull'altro dispositivo.
    a.update((d) => setMeal(d, '2026-12-14', 'lunch', [{ recipeId: 'pasta', participantIds: ['anna'], atHome: true }]));
    await a.sync();
    await b.sync();
    expect(b.getData().meals['2026-12-14']?.lunch).toEqual({ portions: [{ recipeId: 'pasta', participantIds: ['anna'], atHome: true }] });
  });

  it('i prodotti aggiunti a mano viaggiano in ordine, eliminazioni comprese', async () => {
    const remote = new MemoryRemote();
    const a = device(remote).engine;
    a.update(sample);
    a.update((d) => toggleChecked(addExtra(d, '2026-12-14', { id: 'sale', name: 'Sale', quantity: null, unit: 'qb', aisle: 'pantry' }, { index: 0 }), '2026-12-14', 'extra:caffe'));
    await a.sync();
    expect(Object.fromEntries([...remote.tables.shopping_extras.values()].map((r) => [r.row.id, r.row.position]))).toEqual({ caffe: 1, sale: 0 });
    const b = device(remote).engine;
    await b.sync();
    expect(b.getData().extras).toEqual(a.getData().extras);
    expect(b.getData().extras['2026-12-14']?.map((e) => e.id)).toEqual(['sale', 'caffe']);
    expect(b.getData().checked['2026-12-14']).toContain('extra:caffe');
    a.update((d) => removeExtra(d, '2026-12-14', 'caffe'));
    await a.sync();
    await b.sync();
    expect(b.getData().extras['2026-12-14']?.map((e) => e.id)).toEqual(['sale']);
    expect(b.getData().checked['2026-12-14']).not.toContain('extra:caffe');
  });

  it('uno stato salvato prima dei prodotti aggiunti a mano riparte e li scarica', async () => {
    const remote = new MemoryRemote();
    const a = device(remote).engine;
    a.update(sample);
    await a.sync();
    const { shopping_extras: _rows, ...rows } = a.getSnapshot().rows;
    const { shopping_extras: _cursor, ...cursors } = a.getSnapshot().cursors;
    const old = { ...a.getSnapshot(), rows, cursors } as unknown as SyncSnapshot;
    const b = device(remote, old).engine;
    expect(b.getData().extras).toEqual({});
    await b.sync();
    expect(b.getData()).toEqual(a.getData());
  });

  it('reset riparte vuoto, senza la coda della famiglia vecchia', async () => {
    const old = new MemoryRemote();
    const { engine, saved } = device(old);
    engine.update(() => sample());
    old.offline = true;
    await engine.sync();
    expect(engine.getPendingCount()).toBeGreaterThan(0);

    engine.reset();
    expect(engine.getData()).toEqual(emptyAppData());
    expect(engine.getPendingCount()).toBe(0);
    expect(saved.at(-1)).toEqual(emptySnapshot());
  });
});
