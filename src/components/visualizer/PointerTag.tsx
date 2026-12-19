import styles from './PointerTag.module.css';

interface PointerTagProps {
  label: string;
  tone?: 'accent' | 'accent2' | 'muted' | 'success' | 'danger';
}

export function PointerTag({ label, tone = 'accent' }: PointerTagProps) {
  return <span className={`${styles.tag} ${styles[tone]}`}>{label}</span>;
}
