import { useState } from 'react';
import styles from './PasswordField.module.css';

export interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Dice al gestore delle password se proporre quella salvata o crearne una. */
  autoComplete: 'current-password' | 'new-password';
  invalid?: boolean;
  /** Id del testo che descrive il campo (regola o errore). */
  describedBy?: string;
}

/** Campo password con "Mostra" / "Nascondi". */
export function PasswordField({ id, label, value, onChange, autoComplete, invalid = false, describedBy }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={styles.wrap}>
        <input
          id={id}
          name="password"
          className={`input ${styles.input}`}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
        <button type="button" className={styles.toggle} aria-label={visible ? 'Nascondi password' : 'Mostra password'} onClick={() => setVisible(!visible)}>
          {visible ? 'Nascondi' : 'Mostra'}
        </button>
      </div>
    </div>
  );
}
