import type { CSSProperties } from 'react';
import { motion } from 'motion/react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { BarRole, PointerMarker } from '../../types/structures';
import { PointerTag } from './PointerTag';
import styles from './Bars.module.css';

interface BarsProps {
  values: ReadonlyArray<number>;
  ids: ReadonlyArray<number>;
  roles: Record<number, BarRole>;
  sorted: ReadonlyArray<number>;
  pointers?: ReadonlyArray<PointerMarker>;
  range?: [number, number];
  hole?: number;
  floating?: { value: number; index: number; id: number };
  keyMode?: 'id' | 'index';
}

export function Bars({
  values,
  ids,
  roles,
  sorted,
  pointers = [],
  range,
  hole,
  floating,
  keyMode = 'id',
}: BarsProps) {
  const isNarrow = useMediaQuery('(max-width: 520px)');
  const n = values.length;
  if (n === 0) return null;

  let maxVal = 1;
  for (let i = 0; i < n; i++) {
    if (values[i] > maxVal) maxVal = values[i];
  }
  if (floating && floating.value > maxVal) maxVal = floating.value;

  const sortedSet = new Set(sorted);
  const gridStyle = { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` };
  const hideLabels = isNarrow ? n > 10 : n > 18;

  return (
    <div className={styles.wrap}>
      <div className={styles.chartArea} style={gridStyle} role="list" aria-label="Sorting bars">
        {values.map((val, idx) => {
          const isHole = hole === idx;
          const isFloatingHere = floating?.index === idx;
          const displayVal = isFloatingHere ? floating.value : val;
          const ratio = Math.max(0.06, displayVal / maxVal);
          const role: BarRole | undefined =
            roles[idx] ?? (sortedSet.has(idx) ? 'sorted' : undefined);
          const roleClass = role && role !== 'default' ? styles[role] : '';
          const colKey = keyMode === 'id' ? ids[idx] : idx;

          const barStyle = { '--ratio': ratio } as CSSProperties;

          return (
            <motion.div
              key={colKey}
              layout={keyMode === 'id'}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              className={styles.col}
              style={barStyle}
              role="listitem"
              aria-label={`Index ${idx}, value ${displayVal}`}
            >
              <div className={isFloatingHere ? `${styles.fillTrack} ${styles.floatingKey}` : styles.fillTrack}>
                <div
                  className={
                    isHole && !isFloatingHere
                      ? `${styles.fill} ${styles.hole}`
                      : roleClass
                        ? `${styles.fill} ${roleClass}`
                        : styles.fill
                  }
                />
                {!hideLabels && (!isHole || isFloatingHere) ? (
                  <div className={styles.labelMover}>
                    <span className={styles.valLabel}>{displayVal}</span>
                  </div>
                ) : null}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className={styles.rangeRow} style={gridStyle} aria-hidden="true">
        {range ? (
          <div
            className={styles.rangeBar}
            style={{
              gridColumn: `${range[0] + 1} / ${range[1] + 2}`,
            }}
          />
        ) : null}
      </div>

      {!hideLabels ? (
        <div className={styles.idxRow} style={gridStyle} aria-hidden="true">
          {values.map((_, idx) => (
            <span key={idx} className={styles.idxLabel}>
              {idx}
            </span>
          ))}
        </div>
      ) : null}

      <div className={styles.pointerRow} style={gridStyle}>
        {values.map((_, idx) => {
          const here = pointers.filter((p) => p.index === idx);
          return (
            <div key={idx} className={styles.pointerCell}>
              {here.map((p) => (
                <PointerTag key={p.label} label={p.label} tone={p.tone ?? 'accent'} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
