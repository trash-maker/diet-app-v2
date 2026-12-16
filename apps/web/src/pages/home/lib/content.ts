import type { FeatureIconName } from '../components/feature-icon';

/** Ancore delle sezioni della pagina, usate dai link interni. */
export const SECTION_IDS = {
  features: 'funzionalita',
  howItWorks: 'come-funziona',
} as const;

export interface Feature {
  icon: FeatureIconName;
  title: string;
  text: string;
}

export const FEATURES: readonly Feature[] = [
  {
    icon: 'people',
    title: 'Partecipanti',
    text: 'Gestisci le persone che seguono la dieta: ognuna ha le sue ricette ammesse.',
  },
  {
    icon: 'book',
    title: 'Ricette con ingredienti',
    text: 'Ogni ricetta elenca ingredienti e quantità, ed è la base per calcolare la spesa.',
  },
  {
    icon: 'calendar-check',
    title: 'Giorni ammessi',
    text: 'Indica per ogni partecipante in quali giorni della settimana una ricetta si può mangiare.',
  },
  {
    icon: 'grid',
    title: 'Pianificazione settimanale',
    text: 'Componi colazione, metà mattina, pranzo, pomeriggio e cena per tutti i giorni della settimana.',
  },
  {
    icon: 'arrow-right',
    title: 'Settimana corrente e future',
    text: 'Apri subito la settimana in corso e prepara in anticipo quelle successive.',
  },
  {
    icon: 'checklist',
    title: 'Lista della spesa',
    text: 'Calcolata dalla pianificazione, da depennare mentre fai la spesa. Passi dal piano alla lista con un tocco.',
  },
];

export interface Step {
  title: string;
  text: string;
}

export const STEPS: readonly Step[] = [
  { title: 'Aggiungi i partecipanti', text: 'Chi segue la dieta insieme a te.' },
  { title: 'Crea le ricette', text: 'Ingredienti, quantità e giorni ammessi per ciascuno.' },
  { title: 'Pianifica la settimana', text: 'Assegna una ricetta a ogni pasto di ogni giorno.' },
  { title: 'Fai la spesa', text: 'Apri la lista calcolata e depenna ciò che metti nel carrello.' },
];

/** Repository del progetto, per l'invito a mettere una stella. */
export const REPO_URL = 'https://github.com/trash-maker/diet-app-v2';
export const COPYRIGHT = '2026 trash-maker';
