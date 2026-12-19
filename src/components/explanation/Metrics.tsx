import styles from './Metrics.module.css';

export interface MetricItem {
  label: string;
  value: string | number;
}

export function Metrics({ items }: { items: ReadonlyArray<MetricItem> }) {
  if (items.length === 0) return null;
  return (
    <dl className={styles.row}>
      {items.map((item) => (
        <div key={item.label} className={styles.item}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
