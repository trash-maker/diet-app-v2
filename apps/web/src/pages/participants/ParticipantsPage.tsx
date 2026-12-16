import { useState } from 'react';
import {
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  TONES,
  addParticipant,
  countAllowedRecipes,
  removeParticipant,
  updateParticipant,
  type AllowedRecipesSource,
  type MealSlot,
  type Participant,
} from '@diet-app/nutrition';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { newId, useAppData } from '@/data';
import { useTheme } from '@/theme';
import { ParticipantCard } from './components/participant-card';
import { ParticipantDialog } from './components/participant-dialog';
import styles from './ParticipantsPage.module.css';

interface Draft {
  id: string | null;
  name: string;
  tone: Participant['tone'];
  usualSlots: MealSlot[];
  source: string;
}

const recipesLabel = (count: number) => (count === 1 ? '1 ricetta ammessa' : `${count} ricette ammesse`);

/** Le persone che seguono la dieta: aggiunta, modifica e rimozione. */
export function ParticipantsPage() {
  const { theme, setTheme } = useTheme();
  const { data, update, saveFailed } = useAppData();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const openNew = () => {
    const used = new Set(data.participants.map((p) => p.tone));
    setDraft({ id: null, name: '', tone: TONES.find((t) => !used.has(t)) ?? 'green', usualSlots: [...MEAL_SLOTS], source: 'all' });
    setSubmitted(false);
  };

  const openEdit = (p: Participant) => {
    setDraft({ id: p.id, name: p.name, tone: p.tone, usualSlots: [...p.usualSlots], source: 'all' });
    setSubmitted(false);
    setConfirmingRemove(false);
  };

  const close = () => {
    setDraft(null);
    setConfirmingRemove(false);
  };

  const nameTaken = (name: string, id: string | null) => data.participants.some((p) => p.id !== id && p.name.trim().toLocaleLowerCase('it') === name.trim().toLocaleLowerCase('it'));
  const nameError = (d: Draft) => (!d.name.trim() ? 'Scrivi il nome.' : nameTaken(d.name, d.id) ? 'C’è già una persona con questo nome.' : undefined);

  const save = () => {
    if (!draft) return;
    setSubmitted(true);
    if (nameError(draft)) return;
    const participant: Participant = {
      id: draft.id ?? newId(),
      name: draft.name.trim(),
      tone: draft.tone,
      usualSlots: MEAL_SLOTS.filter((s) => draft.usualSlots.includes(s)),
    };
    if (draft.id) {
      update((d) => updateParticipant(d, participant));
    } else {
      const source: AllowedRecipesSource =
        draft.source === 'all' ? { kind: 'all' } : draft.source === 'none' ? { kind: 'none' } : { kind: 'copy', participantId: draft.source };
      update((d) => addParticipant(d, participant, source));
    }
    close();
  };

  const copyOptions = data.participants.map((p) => ({ value: p.id, label: `Come ${p.name} (${recipesLabel(countAllowedRecipes(data.recipes, p.id))})` }));
  const sourceName = data.participants.find((p) => p.id === draft?.source)?.name;
  const sourceHint =
    draft?.source === 'all'
      ? 'Potrai escludere ricette e giorni dalla scheda di ogni ricetta.'
      : draft?.source === 'none'
        ? 'Finché non ammetti qualche ricetta non potrai pianificarne per questa persona.'
        : `Copia i giorni ammessi di ${sourceName}: comodo per chi segue la stessa dieta.`;

  return (
    <AppShell active="participants" theme={theme} onThemeChange={setTheme} saveFailed={saveFailed}>
      <div className={styles.head}>
        <div className={styles.titles}>
          <h1>Partecipanti</h1>
          <p className={styles.lead}>Le persone che seguono la dieta. Nelle ricette scegli in quali giorni ognuna può mangiarle.</p>
        </div>
        <button type="button" className="btn btnPrimary" onClick={openNew}>
          + Nuovo partecipante
        </button>
      </div>

      {data.participants.length === 0 ? (
        <EmptyState
          title="Nessun partecipante"
          actions={
            <button type="button" className="btn btnPrimary" onClick={openNew}>
              Aggiungi la prima persona
            </button>
          }
        >
          <p>Aggiungi chi segue la dieta: per ognuno potrai pianificare piatti diversi o lo stesso per tutti.</p>
        </EmptyState>
      ) : (
        <ul className={styles.grid}>
          {data.participants.map((p) => (
            <li key={p.id}>
              <ParticipantCard
                name={p.name}
                tone={p.tone}
                summary={recipesLabel(countAllowedRecipes(data.recipes, p.id))}
                meals={p.usualSlots.length ? p.usualSlots.map((s) => MEAL_SLOT_LABELS[s]).join(', ') : 'nessuno'}
                onEdit={() => openEdit(p)}
              />
            </li>
          ))}
        </ul>
      )}

      {draft && (
        <ParticipantDialog
          mode={draft.id ? 'edit' : 'new'}
          name={draft.name}
          tone={draft.tone}
          usualSlots={draft.usualSlots}
          nameError={submitted ? nameError(draft) : undefined}
          recipesSource={draft.source}
          sourceOptions={[{ value: 'all', label: 'Tutte le ricette, tutti i giorni' }, ...copyOptions, { value: 'none', label: 'Nessuna: le scelgo dopo' }]}
          sourceHint={sourceHint}
          confirmingRemove={confirmingRemove}
          onNameChange={(name) => setDraft({ ...draft, name })}
          onToneChange={(tone) => setDraft({ ...draft, tone })}
          onToggleSlot={(slot) =>
            setDraft({ ...draft, usualSlots: draft.usualSlots.includes(slot) ? draft.usualSlots.filter((s) => s !== slot) : [...draft.usualSlots, slot] })
          }
          onRecipesSourceChange={(source) => setDraft({ ...draft, source })}
          onRemove={() => {
            if (!draft.id) return;
            if (!confirmingRemove) {
              setConfirmingRemove(true);
              return;
            }
            const id = draft.id;
            update((d) => removeParticipant(d, id));
            close();
          }}
          onSave={save}
          onClose={close}
        />
      )}
    </AppShell>
  );
}
