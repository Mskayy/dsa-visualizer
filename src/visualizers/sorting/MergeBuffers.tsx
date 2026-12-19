import type { MergeBuffers as MergeBuffersData } from '../../types/structures';
import styles from './MergeBuffers.module.css';

export function MergeBuffers({ buffers }: { buffers: MergeBuffersData }) {
  const takenL = new Set(buffers.takenL);
  const takenR = new Set(buffers.takenR);

  return (
    <div className={styles.wrap} aria-label="Temporary merge buffers">
      <div className={styles.buffer}>
        <span className={styles.name}>L</span>
        <div className={styles.cells}>
          {buffers.left.map((v, idx) => {
            const isTaken = takenL.has(idx);
            const isCurr = idx === buffers.i && !isTaken;
            const cls = isTaken
              ? `${styles.cell} ${styles.taken}`
              : isCurr
                ? `${styles.cell} ${styles.leftActive}`
                : styles.cell;
            return (
              <span key={idx} className={cls}>
                {v}
              </span>
            );
          })}
        </div>
      </div>

      <div className={styles.buffer}>
        <span className={styles.name}>R</span>
        <div className={styles.cells}>
          {buffers.right.map((v, idx) => {
            const isTaken = takenR.has(idx);
            const isCurr = idx === buffers.j && !isTaken;
            const cls = isTaken
              ? `${styles.cell} ${styles.taken}`
              : isCurr
                ? `${styles.cell} ${styles.rightActive}`
                : styles.cell;
            return (
              <span key={idx} className={cls}>
                {v}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
