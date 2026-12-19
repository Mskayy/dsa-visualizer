import { motion } from 'motion/react';
import type { CellRole, PointerMarker } from '../../types/structures';
import { PointerTag } from './PointerTag';
import styles from './ArrayCells.module.css';

export interface CellItem {
  key: string | number;
  index: number;
  value: number | null;
  role?: CellRole;
}

interface ArrayCellsProps {
  cells: ReadonlyArray<CellItem>;
  pointers?: ReadonlyArray<PointerMarker>;
  showIndices?: boolean;
  label?: string;
}

export function ArrayCells({
  cells,
  pointers = [],
  showIndices = true,
  label = 'Array elements',
}: ArrayCellsProps) {
  const count = cells.length;
  const colStyle = {
    gridTemplateColumns: `repeat(${Math.max(count, 1)}, auto)`,
  };

  return (
    <div className={styles.scroll}>
      <div className={styles.grid} style={colStyle} role="list" aria-label={label}>
        {cells.map((cell) => {
          const topPointers = pointers.filter(
            (p) => p.index === cell.index && (p.side ?? 'top') === 'top',
          );
          const bottomPointers = pointers.filter(
            (p) => p.index === cell.index && p.side === 'bottom',
          );
          const role = cell.role ?? 'default';
          const roleClass = role !== 'default' ? styles[role] : '';

          return (
            <motion.div
              key={cell.key}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={styles.cellWrap}
              role="listitem"
            >
              <div className={styles.pointerRowTop}>
                {topPointers.map((p) => (
                  <PointerTag key={p.label} label={p.label} tone={p.tone ?? 'accent'} />
                ))}
              </div>
              {showIndices ? <span className={styles.index}>{cell.index}</span> : null}
              <div className={roleClass ? `${styles.cell} ${roleClass}` : styles.cell}>
                {cell.value === null ? '' : cell.value}
              </div>
              <div className={styles.pointerRowBottom}>
                {bottomPointers.map((p) => (
                  <PointerTag key={p.label} label={p.label} tone={p.tone ?? 'accent'} />
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
