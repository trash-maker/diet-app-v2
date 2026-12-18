import type { TextRange } from '@diet-app/nutrition';
import styles from './Highlight.module.css';

export interface HighlightProps {
  text: string;
  /** Tratto da evidenziare; senza, il testo è mostrato così com'è. */
  range?: TextRange;
}

/** Testo con evidenziata la parola trovata dalla ricerca. */
export function Highlight({ text, range }: HighlightProps) {
  if (!range) return <>{text}</>;
  return (
    <>
      {text.slice(0, range.start)}
      <mark className={styles.mark}>{text.slice(range.start, range.end)}</mark>
      {text.slice(range.end)}
    </>
  );
}
