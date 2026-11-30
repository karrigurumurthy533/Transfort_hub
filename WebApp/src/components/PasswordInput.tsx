import React, { useId, useState } from 'react';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
  maxLength?: number;
};

export function PasswordInput({ label, value, onChange, autoComplete, minLength = 8, maxLength = 128 }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return <label className="password-input-field" htmlFor={id}>{label}
    <input id={id} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required minLength={minLength} maxLength={maxLength} value={value} onChange={(event) => onChange(event.target.value)} />
    <button className="password-input-toggle" type="button" aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible((current) => !current)}>
      {visible ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7a10 10 0 0 0 3-.5"/></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>}
    </button>
  </label>;
}
