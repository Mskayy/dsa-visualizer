import type { ReactNode } from 'react';
import styles from './StageEmpty.module.css';

interface StageEmptyProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function StageEmpty({ title, description, action }: StageEmptyProps) {
  return (
    <div className={styles.box}>
      <p className={styles.title}>{title}</p>
      <p className={styles.body}>{description}</p>
      {action}
    </div>
  );
}
