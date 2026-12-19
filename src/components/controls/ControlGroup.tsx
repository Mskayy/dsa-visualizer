import type { ReactNode } from 'react';
import styles from './ControlGroup.module.css';

interface ControlGroupProps {
  title: string;
  children: ReactNode;
  row?: boolean;
}

export function ControlGroup({ title, children, row = false }: ControlGroupProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{title}</legend>
      {row ? <div className={styles.row}>{children}</div> : children}
    </fieldset>
  );
}
