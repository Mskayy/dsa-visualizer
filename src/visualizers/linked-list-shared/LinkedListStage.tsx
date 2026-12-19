import { useEffect, useId, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { StageEmpty } from '../../components/visualizer/StageEmpty';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { LLState } from '../../types/structures';
import { computeLinkedListLayout } from './layout';
import styles from './LinkedListStage.module.css';

interface LinkedListStageProps {
  state: LLState;
  doubly?: boolean;
  label: string;
}

function linkPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bendY = 0,
): string {
  const dx = x2 - x1;
  const c = Math.max(28, Math.abs(dx) * 0.45);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + (dx >= 0 ? c : -c)).toFixed(1)} ${(y1 + bendY).toFixed(1)}, ${(x2 - (dx >= 0 ? c : -c)).toFixed(1)} ${(y2 + bendY).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function LinkedListStage({ state, doubly = false, label }: LinkedListStageProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const arrowMutedId = `${uid}-muted`;
  const arrowAccentId = `${uid}-accent`;
  const arrowPrevId = `${uid}-prev`;

  const layout = useMemo(() => computeLinkedListLayout(state, doubly), [state, doubly]);
  const nodeList = Object.values(layout.positions);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || state.activeNodes.length === 0) return;
    const pos = layout.positions[state.activeNodes[0]];
    if (!pos) return;
    const targetLeft = Math.max(0, pos.x - el.clientWidth / 2 + pos.w / 2);
    if (Math.abs(targetLeft - el.scrollLeft) > el.clientWidth * 0.35) {
      el.scrollTo({ left: targetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [state.activeNodes, layout.positions, reducedMotion]);

  if (nodeList.length === 0) {
    return (
      <div className={styles.emptyHead}>
        <span className={styles.headNull}>head → NULL</span>
        <StageEmpty
          title="List is empty"
          description="head points to NULL. Insert a value to allocate the first node."
        />
      </div>
    );
  }

  const activeSet = new Set(state.activeNodes);
  const activeLinkKey = new Set(state.activeLinks.map((l) => `${l.from}:${l.field}`));

  // Group pointer variable labels by target node id
  const labelsByNode = new Map<string, string[]>();
  const addLabel = (id: string | null | undefined, name: string) => {
    if (!id || !layout.positions[id]) return;
    const existing = labelsByNode.get(id) ?? [];
    existing.push(name);
    labelsByNode.set(id, existing);
  };
  addLabel(state.head, 'head');
  for (const [varName, id] of Object.entries(state.vars)) {
    addLabel(id, varName);
  }

  return (
    <div ref={scrollerRef} className={styles.scroller}>
      <svg
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className={styles.svg}
        role="img"
        aria-label={label}
      >
        <defs>
          <marker
            id={arrowMutedId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className={styles.arrowHead} />
          </marker>
          <marker
            id={arrowAccentId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className={styles.arrowHeadActive} />
          </marker>
          <marker
            id={arrowPrevId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" className={styles.arrowHeadPrev} />
          </marker>
        </defs>

        {/* Draw real links straight from node pointers */}
        {nodeList.map((pos) => {
          const data = state.nodes[pos.id];
          if (!data || pos.isGhost) return null;

          const nextIsActive = activeLinkKey.has(`${pos.id}:next`);
          const prevIsActive = activeLinkKey.has(`${pos.id}:prev`);

          const nextStartX = pos.x + pos.w - 14;
          const nextStartY = doubly ? pos.y + 15 : pos.y + pos.h / 2;

          let nextEl: React.ReactNode = null;
          if (data.next && layout.positions[data.next]) {
            const target = layout.positions[data.next];
            const endX = target.x;
            const endY = doubly ? target.y + 15 : target.y + target.h / 2;
            const sameRow = Math.abs(target.y - pos.y) < 12;
            const d = linkPath(
              pos.x + pos.w,
              nextStartY,
              endX - 2,
              endY,
              sameRow && target.x < pos.x ? -34 : 0,
            );
            nextEl = (
              <path
                d={d}
                className={nextIsActive ? `${styles.link} ${styles.linkActive}` : styles.link}
                markerEnd={`url(#${nextIsActive ? arrowAccentId : arrowMutedId})`}
              />
            );
          } else {
            nextEl = (
              <g>
                <line
                  x1={nextStartX + 14}
                  y1={nextStartY}
                  x2={nextStartX + 32}
                  y2={nextStartY}
                  className={styles.link}
                />
                <text x={nextStartX + 36} y={nextStartY} className={styles.nullText}>
                  NULL
                </text>
              </g>
            );
          }

          let prevEl: React.ReactNode = null;
          if (doubly) {
            const prevStartY = pos.y + pos.h - 15;
            if (data.prev && layout.positions[data.prev]) {
              const target = layout.positions[data.prev];
              const endX = target.x + target.w;
              const endY = target.y + target.h - 15;
              const d = linkPath(pos.x, prevStartY, endX + 2, endY, 0);
              prevEl = (
                <path
                  d={d}
                  className={
                    prevIsActive
                      ? `${styles.link} ${styles.linkActive}`
                      : `${styles.link} ${styles.linkPrev}`
                  }
                  markerEnd={`url(#${prevIsActive ? arrowAccentId : arrowPrevId})`}
                />
              );
            } else if (pos.id === state.head) {
              prevEl = (
                <g>
                  <line
                    x1={pos.x}
                    y1={prevStartY}
                    x2={pos.x - 18}
                    y2={prevStartY}
                    className={`${styles.link} ${styles.linkPrev}`}
                  />
                  <text x={pos.x - 52} y={prevStartY} className={styles.nullText}>
                    NULL
                  </text>
                </g>
              );
            }
          }

          return (
            <g key={`links-${pos.id}`}>
              {nextEl}
              {prevEl}
            </g>
          );
        })}

        {/* Nodes */}
        {nodeList.map((pos) => {
          const isActive = activeSet.has(pos.id);
          const isFound = state.foundId === pos.id;
          const labels = labelsByNode.get(pos.id) ?? [];

          const boxCls = isFound
            ? `${styles.nodeBox} ${styles.nodeFound}`
            : isActive
              ? `${styles.nodeBox} ${styles.nodeActive}`
              : styles.nodeBox;

          const dataX = doubly ? pos.x + pos.w / 2 : pos.x + 32;

          return (
            <motion.g
              key={pos.id}
              initial={false}
              animate={{
                x: pos.x,
                y: pos.y,
                opacity: pos.isGhost ? 0.15 : 1,
              }}
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 360, damping: 32 }
              }
            >
              <rect
                x={0}
                y={0}
                width={pos.w}
                height={pos.h}
                rx={8}
                className={boxCls}
              />
              {doubly ? (
                <>
                  <line x1={32} y1={0} x2={32} y2={pos.h} className={styles.nodeDivider} />
                  <line
                    x1={pos.w - 32}
                    y1={0}
                    x2={pos.w - 32}
                    y2={pos.h}
                    className={styles.nodeDivider}
                  />
                  <text x={16} y={pos.h / 2} className={styles.fieldLabel}>
                    prev
                  </text>
                  <text x={pos.w - 16} y={pos.h / 2} className={styles.fieldLabel}>
                    next
                  </text>
                </>
              ) : (
                <>
                  <line x1={62} y1={0} x2={62} y2={pos.h} className={styles.nodeDivider} />
                  <text x={79} y={pos.h / 2} className={styles.fieldLabel}>
                    next
                  </text>
                </>
              )}

              <text x={dataX - pos.x} y={pos.h / 2} className={styles.dataText}>
                {pos.value}
              </text>

              {labels.map((lbl, li) => (
                <text
                  key={lbl}
                  x={pos.w / 2}
                  y={-14 - li * 16}
                  className={
                    lbl === 'head'
                      ? `${styles.varText} ${styles.varHead}`
                      : lbl === 'temp'
                        ? `${styles.varText} ${styles.varTemp}`
                        : styles.varText
                  }
                >
                  {lbl}
                </text>
              ))}
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
