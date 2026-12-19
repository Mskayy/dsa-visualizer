import { useState } from 'react';
import type { FormEvent } from 'react';
import { parseNumberList } from '../../lib/parseInput';
import type { NumberListOptions } from '../../lib/parseInput';
import { Button } from './Button';
import { TextField } from './Field';
import styles from './NumberListForm.module.css';

interface NumberListFormProps {
  label: string;
  placeholder?: string;
  buttonLabel?: string;
  options: NumberListOptions;
  value?: string;
  onValueChange?: (value: string) => void;
  onLoad: (values: number[]) => void;
  disabled?: boolean;
}

export function NumberListForm({
  label,
  placeholder = '40, 10, 30, 20, 50…',
  buttonLabel = 'Load',
  options,
  value,
  onValueChange,
  onLoad,
  disabled = false,
}: NumberListFormProps) {
  const [internal, setInternal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const text = value !== undefined ? value : internal;

  const setText = (next: string) => {
    if (onValueChange) onValueChange(next);
    else setInternal(next);
    if (error) setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = parseNumberList(text, options);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    onLoad(res.values);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label={label}
        name="numberList"
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={error}
        disabled={disabled}
        className={styles.inputWrap}
      />
      <Button
        type="submit"
        compact
        disabled={disabled}
        className={styles.submit}
      >
        {buttonLabel}
      </Button>
    </form>
  );
}
