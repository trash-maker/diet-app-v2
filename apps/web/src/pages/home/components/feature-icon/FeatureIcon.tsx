export type FeatureIconName = 'people' | 'book' | 'calendar-check' | 'grid' | 'arrow-right' | 'checklist';

export interface FeatureIconProps {
  name: FeatureIconName;
  size?: number;
}

const PATHS: Record<FeatureIconName, string> = {
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM8 7h8M8 11h6',
  'calendar-check': 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15l2 2 4-4',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  checklist: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
};

/** Icona a tratto delle funzionalità; decorativa, segue il colore del testo. */
export function FeatureIcon({ name, size = 24 }: FeatureIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
