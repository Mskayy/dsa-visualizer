import styles from './WorkspaceSkeleton.module.css';

export function WorkspaceSkeleton() {
  return (
    <div className={styles.grid} aria-busy="true" aria-label="Loading visualizer">
      <div className={`glass-panel ${styles.panel}`}>
        <div className={`${styles.bar} ${styles.short}`} />
        <div className={`${styles.bar} ${styles.stage}`} />
        <div className={`${styles.bar} ${styles.mid}`} />
        <div className={`${styles.bar} ${styles.mid}`} />
      </div>
      <div className={`glass-panel ${styles.panel}`}>
        <div className={`${styles.bar} ${styles.short}`} />
        <div className={`${styles.bar} ${styles.line}`} />
        <div className={`${styles.bar} ${styles.lineShort}`} />
        <div className={`${styles.bar} ${styles.line}`} />
        <div className={`${styles.bar} ${styles.lineShort}`} />
        <div className={`${styles.bar} ${styles.line}`} />
      </div>
    </div>
  );
}
