import {
  ArrowLeftRight,
  CircleCheck,
  CircleX,
  Info,
  TriangleAlert,
} from 'lucide-react';
import type { EventKind } from '../../types/execution';
import styles from './StatusLine.module.css';

interface StatusLineProps {
  kind: EventKind;
  description: string;
}

function StatusIcon({ kind }: { kind: EventKind }) {
  switch (kind) {
    case 'compare':
    case 'swap':
      return <ArrowLeftRight size={16} aria-hidden="true" />;
    case 'error':
      return <TriangleAlert size={16} aria-hidden="true" />;
    case 'found':
    case 'success':
    case 'done':
      return <CircleCheck size={16} aria-hidden="true" />;
    case 'notFound':
      return <CircleX size={16} aria-hidden="true" />;
    default:
      return <Info size={16} aria-hidden="true" />;
  }
}

export function StatusLine({ kind, description }: StatusLineProps) {
  const toneClass =
    kind === 'error'
      ? styles.error
      : kind === 'found'
        ? styles.found
        : kind === 'success'
          ? styles.success
          : kind === 'notFound'
            ? styles.notFound
            : kind === 'compare' || kind === 'swap'
              ? styles.compare
              : kind === 'done'
                ? styles.done
                : '';

  return (
    <div
      className={toneClass ? `${styles.box} ${toneClass}` : styles.box}
      role="status"
      aria-live="polite"
    >
      <span className={styles.icon}>
        <StatusIcon kind={kind} />
      </span>
      <p className={styles.text}>{description}</p>
    </div>
  );
}
