import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AISLE_LABELS,
  MEAL_SLOT_LABELS,
  addExtra,
  atHomePortions,
  buildShoppingList,
  clearChecked,
  extraKey,
  formatQuantity,
  removeExtra,
  startOfWeek,
  toggleChecked,
  weekDates,
  type ExtraItem,
  type IsoDate,
} from '@diet-app/nutrition';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { ViewTabs } from '@/components/view-tabs';
import { WeekHeader } from '@/components/week-header';
import { useAppData } from '@/data';
import { useWeekParams } from '@/hooks/useWeekParams';
import { dayOfMonth, formatWeekdayShort, formatWeekRange, weekTitle } from '@/lib/dates';
import { weekViewTabs } from '@/lib/week-views';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import { AisleGroup } from './components/aisle-group';
import { AtHomeList, type AtHomeListItem } from './components/at-home-list';
import { ExtraDialog } from './components/extra-dialog';
import { ShoppingProgress } from './components/shopping-progress';
import { UndoToast } from './components/undo-toast';
import { useExtraForm } from './hooks/useExtraForm';
import styles from './ShoppingPage.module.css';

/** Un prodotto appena eliminato, per poterlo rimettere com'era. */
interface Removed {
  weekStart: IsoDate;
  item: ExtraItem;
  index: number;
  checked: boolean;
}

/** Lista della spesa della settimana scelta: i prodotti dei pasti più quelli aggiunti a mano. */
export function ShoppingPage() {
  const { theme, setTheme } = useTheme();
  const { data, update, saveFailed } = useAppData();
  const week = useWeekParams();
  const [hideTaken, setHideTaken] = useState(false);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const form = useExtraForm(data.recipes);

  const dates = weekDates(week.weekStart);
  const extras = data.extras[week.weekStart] ?? [];
  const groups = buildShoppingList(data.meals, dates, data.recipes, extras);
  const recipeNames = new Map(data.recipes.map((r) => [r.id, r.name]));
  const atHome: AtHomeListItem[] = atHomePortions(data.meals, dates).map((p) => {
    const recipe = recipeNames.get(p.recipeId) ?? 'Ricetta eliminata';
    const who = data.participants
      .filter((person) => p.participantIds.includes(person.id))
      .map((person) => person.name)
      .join(' e ');
    return {
      key: `${p.date}-${p.slot}-${p.recipeId}`,
      when: `${formatWeekdayShort(p.date)} ${dayOfMonth(p.date)} · ${MEAL_SLOT_LABELS[p.slot]}`,
      dish: p.split ? `${who}: ${recipe}` : recipe,
      to: `${routes.planningDay}?settimana=${startOfWeek(p.date)}&giorno=${p.date}`,
    };
  });
  const checked = new Set(data.checked[week.weekStart] ?? []);
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const taken = groups.reduce((sum, g) => sum + g.items.filter((i) => checked.has(i.key)).length, 0);

  const addProduct = () => {
    const item = form.submit();
    if (!item) return;
    update((d) => addExtra(d, week.weekStart, item));
    form.close();
  };

  const removeProduct = (key: string) => {
    const index = extras.findIndex((e) => extraKey(e.id) === key);
    const item = extras[index];
    if (!item) return;
    update((d) => removeExtra(d, week.weekStart, item.id));
    setRemoved({ weekStart: week.weekStart, item, index, checked: checked.has(key) });
  };

  const undoRemove = () => {
    if (!removed) return;
    update((d) => addExtra(d, removed.weekStart, removed.item, { index: removed.index, checked: removed.checked }));
    setRemoved(null);
  };

  const plus = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );

  return (
    <AppShell active="planning" theme={theme} onThemeChange={setTheme} saveFailed={saveFailed}>
      <div className={styles.toolbar}>
        <WeekHeader
          title={weekTitle(week.weekStart, week.today)}
          range={formatWeekRange(week.weekStart)}
          showToday={!week.isCurrentWeek}
          onPrevious={() => week.goToWeek(-1)}
          onNext={() => week.goToWeek(1)}
          onToday={week.goToToday}
        />
        <ViewTabs label="Vista" tabs={weekViewTabs('shopping', week.search)} />
      </div>

      {total === 0 && atHome.length === 0 ? (
        <EmptyState
          title="Nessun pasto pianificato"
          actions={
            <>
              <Link to={routes.planning + week.search} className="btn btnPrimary">
                Pianifica la settimana
              </Link>
              <button type="button" className="btn" onClick={form.start}>
                {plus} Aggiungi un prodotto
              </button>
            </>
          }
        >
          <p>La lista della spesa si compone da sola con gli ingredienti dei pasti pianificati in questa settimana. Puoi anche aggiungere a mano i prodotti che ti servono.</p>
        </EmptyState>
      ) : (
        <>
          {total > 0 && (
            <ShoppingProgress
              taken={taken}
              total={total}
              hideTaken={hideTaken}
              onHideTakenChange={setHideTaken}
              onReset={() => update((d) => clearChecked(d, week.weekStart))}
            />
          )}
          <button type="button" className={styles.add} onClick={form.start}>
            {plus} Aggiungi un prodotto
          </button>
          {atHome.length > 0 && <AtHomeList items={atHome} />}
          {total === 0 ? (
            <p className={styles.done}>Niente da comprare: i piatti di questa settimana sono già in casa.</p>
          ) : hideTaken && taken === total ? (
            <p className={styles.done}>Hai preso tutto. Buona cucina!</p>
          ) : (
            <div className={styles.groups}>
              {groups.map((group) => {
                const items = group.items.filter((item) => !hideTaken || !checked.has(item.key));
                if (items.length === 0) return null;
                return (
                  <AisleGroup
                    key={group.aisle}
                    title={AISLE_LABELS[group.aisle]}
                    remaining={group.items.filter((i) => !checked.has(i.key)).length}
                    items={items.map((item) => ({
                      key: item.key,
                      name: item.name,
                      quantity: formatQuantity(item.quantity, item.unit),
                      recipes: item.recipes.join(', '),
                      taken: checked.has(item.key),
                      extra: item.extraId !== undefined,
                    }))}
                    onToggle={(key) => update((d) => toggleChecked(d, week.weekStart, key))}
                    onRemove={removeProduct}
                  />
                );
              })}
            </div>
          )}
          <p className={styles.note}>Le quantità sommano gli ingredienti di ogni piatto pianificato, moltiplicati per il numero di persone che lo mangiano. I pezzi sono arrotondati per eccesso. I piatti segnati “già in casa” sono esclusi. I prodotti aggiunti da te valgono solo per questa settimana e si possono eliminare.</p>
        </>
      )}

      {form.open && (
        <ExtraDialog
          eyebrow={`Spesa · ${formatWeekRange(week.weekStart)}`}
          name={form.values.name}
          quantity={form.values.quantity}
          unit={form.values.unit}
          aisle={form.values.aisle}
          nameError={form.errors.name}
          quantityError={form.errors.quantity}
          suggestions={form.suggestions.map((s) => s.name)}
          onNameChange={form.setName}
          onQuantityChange={form.setQuantity}
          onUnitChange={form.setUnit}
          onAisleChange={form.setAisle}
          onSubmit={addProduct}
          onClose={form.close}
        />
      )}
      {removed && <UndoToast key={removed.item.id} message={`“${removed.item.name}” eliminato`} onUndo={undoRemove} onDismiss={() => setRemoved(null)} />}
    </AppShell>
  );
}
