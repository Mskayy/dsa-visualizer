import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Shuffle } from 'lucide-react';
import {
  circularQueueSize,
  createCircularQueueState,
  isCircularQueueFull,
  traceCircularDequeue,
  traceCircularDisplay,
  traceCircularEnqueue,
  traceCircularPeek,
} from '../../algorithms/queue/circularQueue';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { SelectField, TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { getCircularQueueProgram } from '../../data/cpp/circularQueue';
import { STUDY_CIRCULAR_QUEUE } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { randomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import type { VisualizerProps } from '../registry';
import styles from './CircularQueueVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'FRONT / active' },
  { tone: 'accent2', label: 'REAR / checking' },
  { tone: 'used', label: 'Next enqueue slot' },
  { tone: 'success', label: 'Peek result' },
];

const CAP_OPTIONS = Array.from({ length: 7 }, (_, k) => ({
  value: k + 4,
  label: `${k + 4}`,
}));

const CX = 180;
const CY = 180;
const R_INNER = 74;
const R_OUTER = 118;
const R_MID = (R_INNER + R_OUTER) / 2;
const R_IDX = 134;
const R_PTR = 156;
const R_WRAP = 144;

function polar(cx: number, cy: number, r: number, angleRad: number) {
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

function sectorPath(startAngle: number, endAngle: number, innerR: number, outerR: number): string {
  const p1 = polar(CX, CY, outerR, startAngle);
  const p2 = polar(CX, CY, outerR, endAngle);
  const p3 = polar(CX, CY, innerR, endAngle);
  const p4 = polar(CX, CY, innerR, startAngle);
  const large = endAngle - startAngle > Math.PI ? 1 : 0;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export default function CircularQueueVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();
  const reducedMotion = useReducedMotion();

  const [capacity, setCapacity] = useState(6);
  const [valueText, setValueText] = useState('50');
  const [valueError, setValueError] = useState<string | null>(null);

  const ops = useStructureOps(
    () => createCircularQueueState(6, [10, 20, 30, 40]),
    settings.speed,
  );
  const { resetToOriginal, exec, state, run, rebuild } = ops;
  const program = getCircularQueueProgram(state.max);

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setValueError(null);
    setSubtitle('Modulo ring buffer');
  }, [resetToOriginal, setSubtitle]);

  useEffect(() => {
    registerReset(handleResetAll);
    return () => registerReset(null);
  }, [registerReset, handleResetAll]);

  useKeyboardShortcuts({
    onTogglePlay: exec.toggle,
    onStepForward: exec.stepForward,
    onStepBack: exec.stepBack,
    enabled: exec.total > 0,
  });

  const handleEnqueue = () => {
    const res = parseInteger(valueText, { min: -999, max: 999, label: 'Value' });
    if (!res.ok) {
      setValueError(res.error);
      return;
    }
    setValueError(null);
    run((curr) => traceCircularEnqueue(curr, res.value));
    setSubtitle(`enqueue(${res.value})`);
  };

  const handleDequeue = () => {
    setValueError(null);
    run((curr) => traceCircularDequeue(curr));
    setSubtitle('dequeue()');
  };

  const handlePeek = () => {
    setValueError(null);
    run((curr) => traceCircularPeek(curr));
    setSubtitle('peek()');
  };

  const handleDisplay = () => {
    setValueError(null);
    run((curr) => traceCircularDisplay(curr));
    setSubtitle('display()');
  };

  const handleLoad = (vals: number[]) => {
    rebuild(createCircularQueueState(capacity, vals));
    setSubtitle(`Loaded ${Math.min(vals.length, capacity)} items`);
  };

  const handleRandomize = (cap = capacity) => {
    const vals = randomInts(Math.min(4, cap), 1, 99);
    rebuild(createCircularQueueState(cap, vals));
    setSubtitle(`Randomized ${vals.length} items`);
  };

  const count = circularQueueSize(state);
  const full = isCircularQueueFull(state);
  const nextInsert = full ? -1 : (state.rear + 1) % state.max;
  const stepAngle = (Math.PI * 2) / state.max;
  const gap = 0.045;

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description:
          'Dequeue twice and enqueue again to watch rear wrap from index MAX-1 back to index 0.',
      };

  const metrics = [
    { label: 'Size', value: `${count} / ${state.max}` },
    { label: 'front', value: state.front },
    { label: 'rear', value: state.rear },
    { label: 'Next slot', value: full ? 'full' : nextInsert },
  ];

  // Curved wraparound indicator from last slot to slot 0
  let wrapPath = '';
  if (state.wrapArc) {
    const aStart = -Math.PI / 2 + (state.wrapArc.from + 0.5) * stepAngle;
    const aEnd = -Math.PI / 2 + (state.wrapArc.to + 0.5) * stepAngle;
    const pStart = polar(CX, CY, R_WRAP, aStart);
    const pEnd = polar(CX, CY, R_WRAP, aEnd);
    wrapPath = `M ${pStart.x.toFixed(1)} ${pStart.y.toFixed(1)} A ${R_WRAP} ${R_WRAP} 0 0 1 ${pEnd.x.toFixed(1)} ${pEnd.y.toFixed(1)}`;
  }

  return (
    <VisualizerShell
      stage={
        <motion.div
          className={styles.stage}
          animate={state.shake && !reducedMotion ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
          transition={{ duration: 0.36 }}
        >
          <svg
            viewBox="-14 -14 388 388"
            className={styles.svg}
            role="img"
            aria-label={`Circular queue ring with ${count} of ${state.max} slots filled`}
          >
            {Array.from({ length: state.max }, (_, idx) => {
              const a0 = -Math.PI / 2 + idx * stepAngle + gap;
              const a1 = -Math.PI / 2 + (idx + 1) * stepAngle - gap;
              const aMid = (a0 + a1) / 2;
              const val = state.slots[idx];
              const role = state.roles[idx] ?? 'default';
              const isFront = idx === state.front;
              const isRear = idx === state.rear;
              const isNext = idx === nextInsert && val === null && role === 'default';

              const sectorCls =
                role === 'active'
                  ? styles.sectorActive
                  : role === 'compare'
                    ? styles.sectorCompare
                    : role === 'found'
                      ? styles.sectorFound
                      : role === 'error'
                        ? styles.sectorError
                        : isNext
                          ? styles.sectorNext
                          : val !== null
                            ? styles.sectorOccupied
                            : styles.sectorDefault;

              const pVal = polar(CX, CY, R_MID, aMid);
              const pIdx = polar(CX, CY, R_IDX, aMid);
              const pPtr = polar(CX, CY, R_PTR, aMid);

              const ptrLabel =
                isFront && isRear ? 'F/R' : isFront ? 'FRONT' : isRear ? 'REAR' : isNext ? 'next' : '';
              const ptrCls =
                isFront
                  ? `${styles.ptrText} ${styles.ptrFront}`
                  : isRear
                    ? `${styles.ptrText} ${styles.ptrRear}`
                    : `${styles.ptrText} ${styles.ptrNext}`;

              return (
                <g key={idx}>
                  <path d={sectorPath(a0, a1, R_INNER, R_OUTER)} className={sectorCls} />
                  {val !== null ? (
                    <text
                      x={pVal.x}
                      y={pVal.y}
                      className={
                        role === 'active'
                          ? `${styles.valText} ${styles.valTextActive}`
                          : styles.valText
                      }
                    >
                      {val}
                    </text>
                  ) : null}
                  <text x={pIdx.x} y={pIdx.y} className={styles.idxText}>
                    {idx}
                  </text>
                  {ptrLabel ? (
                    <text x={pPtr.x} y={pPtr.y} className={ptrCls}>
                      {ptrLabel}
                    </text>
                  ) : null}
                </g>
              );
            })}

            {wrapPath ? <path d={wrapPath} className={styles.wrapArc} /> : null}

            <text x={CX} y={CY - 8} className={styles.centerMain}>
              {full ? 'Full' : count === 0 ? 'Empty' : `${count} / ${state.max}`}
            </text>
            <text x={CX} y={CY + 14} className={styles.centerSub}>
              {full ? 'ring occupied' : count === 0 ? 'front = rear = -1' : 'mod ' + state.max}
            </text>
          </svg>
        </motion.div>
      }
      extraBelowStage={
        state.output.length > 0 ? (
          <div className={styles.outputBar} aria-live="polite">
            <span>Output (front → rear):</span>
            <span className={styles.outputVal}>{state.output.join(' ')}</span>
          </div>
        ) : null
      }
      legend={LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="Circular queue operations" row>
            <TextField
              label="Value"
              value={valueText}
              onChange={(e) => {
                setValueText(e.target.value);
                if (valueError) setValueError(null);
              }}
              error={valueError}
              inputMode="numeric"
              placeholder="50…"
              className={styles.numField}
            />
            <div className={styles.opButtons}>
              <Button compact variant="primary" onClick={handleEnqueue}>
                Enqueue
              </Button>
              <Button compact onClick={handleDequeue}>
                Dequeue
              </Button>
              <Button compact onClick={handlePeek}>
                Peek
              </Button>
              <Button compact onClick={handleDisplay}>
                Display
              </Button>
            </div>
          </ControlGroup>

          <ControlGroup title="Setup">
            <div className={styles.row}>
              <NumberListForm
                label="Build from values (front to rear)"
                placeholder="10, 20, 30, 40…"
                buttonLabel="Build"
                options={{ min: -999, max: 999, minCount: 0, maxCount: capacity }}
                onLoad={handleLoad}
              />
              <SelectField
                label="Capacity"
                value={capacity}
                options={CAP_OPTIONS}
                className={styles.capField}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setCapacity(next);
                  const kept = state.slots.filter((v): v is number => v !== null).slice(0, next);
                  rebuild(createCircularQueueState(next, kept));
                  setSubtitle(`Capacity set to ${next}`);
                }}
              />
              <Button compact onClick={() => handleRandomize(capacity)}>
                <Shuffle size={14} aria-hidden="true" />
                <span>Randomize</span>
              </Button>
            </div>
          </ControlGroup>
        </>
      }
      transport={
        <Transport
          status={exec.status}
          index={exec.index}
          total={exec.total}
          speed={settings.speed}
          onSpeedChange={setSpeed}
          onTogglePlay={exec.toggle}
          onStepForward={exec.stepForward}
          onStepBack={exec.stepBack}
          onReset={exec.reset}
        />
      }
      program={program}
      activeLine={exec.event?.line ?? null}
      study={STUDY_CIRCULAR_QUEUE}
    />
  );
}
