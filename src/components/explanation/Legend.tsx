import styles from './Legend.module.css';

export type LegendTone =
  | 'accent'
  | 'accent2'
  | 'accent3'
  | 'done'
  | 'success'
  | 'danger'
  | 'warning'
  | 'pivot'
  | 'used'
  | 'muted';

export interface LegendItem {
  tone: LegendTone;
  label: string;
}

export function Legend({ items }: { items: ReadonlyArray<LegendItem> }) {
  if (items.length === 0) return null;
  return (
    <ul className={styles.list} aria-label="Color legend">
      {items.map((item) => (
        <li key={item.label} className={styles.item}>
          <span className={`${styles.swatch} ${styles[item.tone]}`} aria-hidden="true" />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
