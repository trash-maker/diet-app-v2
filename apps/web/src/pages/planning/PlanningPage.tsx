import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MEAL_SLOTS, MEAL_SLOT_LABELS, weekDates } from '@diet-app/nutrition';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { ViewTabs } from '@/components/view-tabs';
import { WeekHeader } from '@/components/week-header';
import { closePasswordHint, createSampleData, shouldHintPassword, useAppData, useDemoImportPending, useSession } from '@/data';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useWeekParams } from '@/hooks/useWeekParams';
import { WEEKDAY_SHORT, dayOfMonth, formatDayLong, formatWeekRange, formatWeekday, formatWeekdayShort, weekTitle } from '@/lib/dates';
import { weekViewTabs } from '@/lib/week-views';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import { DayByPerson } from './components/day-by-person';
import { DayCards } from './components/day-cards';
import { DayStrip } from './components/day-strip';
import { MealEditor } from './components/meal-editor';
import { PasswordHint } from './components/password-hint';
import { PersonFilter } from './components/person-filter';
import { RecipePicker } from './components/recipe-picker';
import { WeekAgenda } from './components/week-agenda';
import { WeekGrid } from './components/week-grid';
import { useMealEditor } from './hooks/useMealEditor';
import { daySegments, makeLookup, mealView } from './lib/view-model';
import styles from './PlanningPage.module.css';

export interface PlanningPageProps {
  /** Settimana intera o un giorno con una colonna per persona. */
  view: 'week' | 'day';
}

const SLOTS = MEAL_SLOTS.map((slot) => ({ slot, label: MEAL_SLOT_LABELS[slot] }));

/** Pianificazione dei pasti della settimana scelta, con la finestra per comporre ogni pasto. */
export function PlanningPage({ view }: PlanningPageProps) {
  const { theme, setTheme } = useTheme();
  const { data, update, saveAlert } = useAppData();
  const { user } = useSession();
  const demoImportPending = useDemoImportPending();
  const [hintClosed, setHintClosed] = useState(false);
  const week = useWeekParams();
  const narrow = useMediaQuery('(max-width: 760px)');
  const [personId, setPersonId] = useState<string | null>(null);
  const { open, editor, picker } = useMealEditor(data, update);

  const lookup = makeLookup(data.recipes, data.participants);
  const dates = weekDates(week.weekStart);
  const filter = data.participants.some((p) => p.id === personId) ? personId : null;
  const ready = data.participants.length > 0 && data.recipes.length > 0;

  // Un riquadro alla volta: prima l'invito della demo, poi la password.
  const showPasswordHint = user !== null && !demoImportPending && !hintClosed && shouldHintPassword(user.id);
  const handleCloseHint = () => {
    if (user) closePasswordHint(user.id);
    setHintClosed(true);
  };

  const dayStrip = (
    <DayStrip
      selected={week.day}
      onSelect={week.selectDay}
      days={dates.map((date, index) => ({
        date,
        short: WEEKDAY_SHORT[index] ?? formatWeekdayShort(date),
        number: dayOfMonth(date),
        longLabel: formatDayLong(date),
        isToday: date === week.today,
        planned: Boolean(data.meals[date]),
      }))}
    />
  );

  let content;
  if (!ready) {
    const empty = data.participants.length === 0 && data.recipes.length === 0;
    content = (
      <EmptyState
        title="Prima di pianificare"
        actions={
          <>
            <Link to={routes.participants} className="btn">
              Aggiungi i partecipanti
            </Link>
            <Link to={routes.recipeNew} className="btn">
              Aggiungi una ricetta
            </Link>
            {empty && (
              <button type="button" className="btn btnPrimary" onClick={() => update(() => createSampleData(week.today))}>
                Prova con i dati d’esempio
              </button>
            )}
          </>
        }
      >
        <p>
          Servono almeno una persona e una ricetta. {empty && 'Oppure parti dai dati d’esempio: tre persone, tredici ricette e la settimana corrente già pianificata.'}
        </p>
      </EmptyState>
    );
  } else if (narrow && view === 'week') {
    content = (
      <>
        <PersonFilter participants={data.participants} value={filter} onChange={setPersonId} />
        <WeekAgenda
          days={dates.map((date) => ({
            date,
            title: `${formatWeekday(date)} ${dayOfMonth(date)}`,
            isToday: date === week.today,
            meals: SLOTS.map(({ slot, label }) => ({ slot, label, view: mealView(data.meals[date], slot, lookup, filter) })),
          }))}
          onOpen={open}
        />
      </>
    );
  } else if (narrow) {
    content = (
      <>
        {dayStrip}
        <PersonFilter participants={data.participants} value={filter} onChange={setPersonId} />
        <DayCards
          title={`${formatWeekday(week.day)} ${dayOfMonth(week.day)}`}
          meals={SLOTS.map(({ slot, label }) => ({ slot, label, view: mealView(data.meals[week.day], slot, lookup, filter) }))}
          onOpen={(slot) => open(week.day, slot)}
        />
      </>
    );
  } else if (view === 'week') {
    content = (
      <>
        <div className={styles.filters}>
          <PersonFilter participants={data.participants} value={filter} onChange={setPersonId} />
          <p className={styles.legend}>
            <span className={styles.swatch} aria-hidden="true" /> Piatti diversi per persona
          </p>
        </div>
        <WeekGrid
          days={dates.map((date, index) => ({ date, label: `${WEEKDAY_SHORT[index]} ${dayOfMonth(date)}`, longLabel: formatDayLong(date), isToday: date === week.today }))}
          slots={SLOTS}
          cells={Object.fromEntries(dates.map((date) => [date, Object.fromEntries(MEAL_SLOTS.map((slot) => [slot, mealView(data.meals[date], slot, lookup, filter)]))]))}
          onOpen={open}
        />
        <p className={styles.note}>Tocca una casella per comporre il pasto: un piatto per tutti o uno per persona.</p>
      </>
    );
  } else {
    content = (
      <>
        {dayStrip}
        <h2 className={styles.dayTitle}>{formatDayLong(week.day)}</h2>
        <DayByPerson
          participants={data.participants}
          rows={SLOTS.map(({ slot, label }) => ({
            slot,
            label,
            segments: daySegments(data.meals[week.day]?.[slot]?.portions, lookup),
            description: data.meals[week.day]?.[slot]?.description,
          }))}
          onOpen={(slot) => open(week.day, slot)}
        />
        <p className={styles.note}>Quando più persone mangiano lo stesso piatto la casella si allarga su di loro. Tocca un pasto per dividerlo o cambiarlo.</p>
      </>
    );
  }

  return (
    <AppShell active="planning" theme={theme} onThemeChange={setTheme} saveAlert={saveAlert}>
      {showPasswordHint && <PasswordHint to={routes.password} onClose={handleCloseHint} />}
      <div className={styles.toolbar}>
        <WeekHeader
          title={weekTitle(week.weekStart, week.today)}
          range={formatWeekRange(week.weekStart)}
          showToday={!week.isCurrentWeek}
          onPrevious={() => week.goToWeek(-1)}
          onNext={() => week.goToWeek(1)}
          onToday={week.goToToday}
        />
        <ViewTabs label="Vista" tabs={weekViewTabs(view, week.search)} />
      </div>
      {content}
      {editor && <MealEditor {...editor} />}
      {picker && <RecipePicker {...picker} />}
    </AppShell>
  );
}
