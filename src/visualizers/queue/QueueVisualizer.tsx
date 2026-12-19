import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Shuffle } from 'lucide-react';
import {
  createQueueState,
  traceQueueDequeue,
  traceQueueDisplay,
  traceQueueEnqueue,
  traceQueueFront,
  traceQueueRear,
} from '../../algorithms/queue/queue';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { SelectField, TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { ArrayCells } from '../../components/visualizer/ArrayCells';
import type { CellItem } from '../../components/visualizer/ArrayCells';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { getQueueProgram } from '../../data/cpp/queue';
import { STUDY_QUEUE } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { randomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import type { CellRole, PointerMarker } from '../../types/structures';
import type { VisualizerProps } from '../registry';
import styles from './QueueVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'Active' },
  { tone: 'accent2', label: 'Checking' },
  { tone: 'success', label: 'Front / Rear peek' },
  { tone: 'used', label: 'Dequeued (wasted)' },
];

const CAP_OPTIONS = Array.from({ length: 7 }, (_, k) => ({
  value: k + 4,
  label: `${k + 4}`,
}));

export default function QueueVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();
  const reducedMotion = useReducedMotion();

  const [capacity, setCapacity] = useState(6);
  const [valueText, setValueText] = useState('40');
  const [valueError, setValueError] = useState<string | null>(null);

  const ops = useStructureOps(() => createQueueState(6, [10, 20, 30]), settings.speed);
  const { resetToOriginal, exec, state, run, rebuild } = ops;
  const program = getQueueProgram(state.max);

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setValueError(null);
    setSubtitle('Array-based linear queue');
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
    run((curr) => traceQueueEnqueue(curr, res.value));
    setSubtitle(`enqueue(${res.value})`);
  };

  const handleDequeue = () => {
    setValueError(null);
    run((curr) => traceQueueDequeue(curr));
    setSubtitle('dequeue()');
  };

  const handleFront = () => {
    setValueError(null);
    run((curr) => traceQueueFront(curr));
    setSubtitle('getFront()');
  };

  const handleRear = () => {
    setValueError(null);
    run((curr) => traceQueueRear(curr));
    setSubtitle('getRear()');
  };

  const handleDisplay = () => {
    setValueError(null);
    run((curr) => traceQueueDisplay(curr));
    setSubtitle('display()');
  };

  const handleLoad = (vals: number[]) => {
    rebuild(createQueueState(capacity, vals));
    setSubtitle(`Loaded ${Math.min(vals.length, capacity)} items`);
  };

  const handleRandomize = (cap = capacity) => {
    const vals = randomInts(Math.min(3, cap), 1, 99);
    rebuild(createQueueState(cap, vals));
    setSubtitle(`Randomized ${vals.length} items`);
  };

  const cells: CellItem[] = state.slots.map((val, idx) => {
    let role: CellRole = state.roles[idx] ?? 'default';
    if (role === 'default') {
      if (state.front !== -1 && idx < state.front) role = 'used';
      else if (val === null) role = 'empty';
    }
    return {
      key: `q-${idx}`,
      index: idx,
      value: val,
      role,
    };
  });

  const pointers: PointerMarker[] = [];
  if (state.front >= 0 && state.front < state.max) {
    pointers.push({ label: 'FRONT', index: state.front, side: 'top', tone: 'accent' });
  }
  if (state.rear >= 0 && state.rear < state.max) {
    pointers.push({ label: 'REAR', index: state.rear, side: 'bottom', tone: 'accent2' });
  }

  const size = state.front === -1 ? 0 : state.rear - state.front + 1;
  const wasted = state.front > 0 ? state.front : 0;

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description:
          'Dequeue moves FRONT right. Notice how slots before FRONT become unusable until the queue empties.',
      };

  const metrics = [
    { label: 'Size', value: `${size} / ${state.max}` },
    { label: 'front', value: state.front },
    { label: 'rear', value: state.rear },
    { label: 'Wasted slots', value: wasted },
  ];

  return (
    <VisualizerShell
      stage={
        <motion.div
          className={styles.stage}
          animate={state.shake && !reducedMotion ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
          transition={{ duration: 0.36 }}
        >
          <ArrayCells cells={cells} pointers={pointers} label="Linear queue array slots" />
          {state.front === -1 ? (
            <span className={styles.emptyTag}>front = -1, rear = -1 (empty)</span>
          ) : null}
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
          <ControlGroup title="Queue operations" row>
            <TextField
              label="Value"
              value={valueText}
              onChange={(e) => {
                setValueText(e.target.value);
                if (valueError) setValueError(null);
              }}
              error={valueError}
              inputMode="numeric"
              placeholder="40…"
              className={styles.numField}
            />
            <div className={styles.opButtons}>
              <Button compact variant="primary" onClick={handleEnqueue}>
                Enqueue
              </Button>
              <Button compact onClick={handleDequeue}>
                Dequeue
              </Button>
              <Button compact onClick={handleFront}>
                Front
              </Button>
              <Button compact onClick={handleRear}>
                Rear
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
                placeholder="10, 20, 30…"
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
                  const current = state.slots.filter((v): v is number => v !== null).slice(0, next);
                  rebuild(createQueueState(next, current));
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
      study={STUDY_QUEUE}
    />
  );
}
