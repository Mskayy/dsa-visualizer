import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Shuffle } from 'lucide-react';
import {
  createStackState,
  traceStackDisplay,
  traceStackPeek,
  traceStackPop,
  traceStackPush,
} from '../../algorithms/stack/stack';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { SelectField, TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { PointerTag } from '../../components/visualizer/PointerTag';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { getStackProgram } from '../../data/cpp/stack';
import { STUDY_STACK } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { randomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import type { VisualizerProps } from '../registry';
import styles from './StackVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'TOP / active' },
  { tone: 'accent2', label: 'Checking' },
  { tone: 'success', label: 'Peek result' },
  { tone: 'danger', label: 'Overflow' },
];

const CAP_OPTIONS = Array.from({ length: 7 }, (_, k) => ({
  value: k + 4,
  label: `${k + 4}`,
}));

export default function StackVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();
  const reducedMotion = useReducedMotion();

  const [capacity, setCapacity] = useState(6);
  const [valueText, setValueText] = useState('42');
  const [valueError, setValueError] = useState<string | null>(null);
  const [pendingCap, setPendingCap] = useState<number | null>(null);

  const ops = useStructureOps(() => createStackState(6, [10, 20, 30]), settings.speed);
  const { resetToOriginal, exec, state, run, rebuild } = ops;

  const program = getStackProgram(state.max);

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setValueError(null);
    setPendingCap(null);
    setSubtitle('Array-based stack');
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

  const handlePush = () => {
    const res = parseInteger(valueText, { min: -999, max: 999, label: 'Value' });
    if (!res.ok) {
      setValueError(res.error);
      return;
    }
    setValueError(null);
    run((curr) => traceStackPush(curr, res.value));
    setSubtitle(`push(${res.value})`);
  };

  const handlePop = () => {
    setValueError(null);
    run((curr) => traceStackPop(curr));
    setSubtitle('pop()');
  };

  const handlePeek = () => {
    setValueError(null);
    run((curr) => traceStackPeek(curr));
    setSubtitle('peek()');
  };

  const handleDisplay = () => {
    setValueError(null);
    run((curr) => traceStackDisplay(curr));
    setSubtitle('display()');
  };

  const handleLoad = (vals: number[]) => {
    rebuild(createStackState(capacity, vals));
    setSubtitle(`Loaded ${Math.min(vals.length, capacity)} items`);
  };

  const handleRandomize = () => {
    const vals = randomInts(3, 1, 99);
    rebuild(createStackState(capacity, vals));
    setSubtitle('Randomized 3 items');
  };

  const applyCapacity = (nextCap: number) => {
    const currentItems = state.slots.slice(0, state.top + 1).filter((v): v is number => v !== null);
    const kept = currentItems.slice(0, nextCap);
    setCapacity(nextCap);
    setPendingCap(null);
    rebuild(createStackState(nextCap, kept));
    setSubtitle(
      kept.length < currentItems.length
        ? `Resized to ${nextCap} (truncated)`
        : `Capacity set to ${nextCap}`,
    );
  };

  const handleCapSelect = (nextCap: number) => {
    const currentCount = state.top + 1;
    if (nextCap < currentCount) {
      setPendingCap(nextCap);
      return;
    }
    applyCapacity(nextCap);
  };

  const slotIndices = Array.from({ length: state.max }, (_, k) => state.max - 1 - k);

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description: 'Push adds to the top; Pop removes from the top. Try pushing past capacity to see overflow.',
      };

  const metrics = [
    { label: 'Size', value: `${state.top + 1} / ${state.max}` },
    { label: 'top', value: state.top },
    { label: 'Step', value: exec.total > 0 ? `${exec.index + 1} / ${exec.total}` : '—' },
  ];

  return (
    <VisualizerShell
      stage={
        <div className={styles.stage}>
          <motion.div
            className={styles.columnWrap}
            animate={
              state.shake && !reducedMotion
                ? { x: [0, -8, 8, -5, 5, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.36 }}
            aria-label="Stack column"
          >
            {slotIndices.map((idx) => {
              const val = state.slots[idx];
              const id = state.ids[idx];
              const role = state.roles[idx] ?? 'default';
              const isTop = idx === state.top;
              const roleClass =
                role === 'active'
                  ? styles.active
                  : role === 'compare'
                    ? styles.compare
                    : role === 'found'
                      ? styles.found
                      : role === 'error'
                        ? styles.error
                        : '';

              return (
                <div key={idx} className={styles.slotRow}>
                  <div className={styles.pointerCol}>
                    {isTop ? <PointerTag label="TOP" tone="accent" /> : null}
                  </div>
                  <div className={styles.slot}>
                    <AnimatePresence mode="popLayout">
                      {val !== null && id !== null ? (
                        <motion.div
                          key={id}
                          initial={reducedMotion ? { opacity: 0 } : { y: -32, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={reducedMotion ? { opacity: 0 } : { y: -28, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className={roleClass ? `${styles.item} ${roleClass}` : styles.item}
                        >
                          {val}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                  <span className={styles.idx}>[{idx}]</span>
                </div>
              );
            })}

            <div className={styles.base}>
              <div className={styles.pointerCol}>
                {state.top === -1 ? <PointerTag label="top = -1" tone="muted" /> : null}
              </div>
              <div className={styles.baseBar} />
              <span className={styles.idx}>base</span>
            </div>
          </motion.div>
        </div>
      }
      extraBelowStage={
        <>
          {state.output.length > 0 ? (
            <div className={styles.outputBar} aria-live="polite">
              <span>Output (top → bottom):</span>
              <span className={styles.outputVal}>{state.output.join(' ')}</span>
            </div>
          ) : null}
          {pendingCap !== null ? (
            <div className={styles.warn} role="alert">
              <span>
                Shrinking capacity to {pendingCap} will drop {state.top + 1 - pendingCap} top
                item(s).
              </span>
              <Button compact variant="danger" onClick={() => applyCapacity(pendingCap)}>
                Resize anyway
              </Button>
              <Button compact variant="ghost" onClick={() => setPendingCap(null)}>
                Cancel
              </Button>
            </div>
          ) : null}
        </>
      }
      legend={LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="Stack operations" row>
            <TextField
              label="Value"
              value={valueText}
              onChange={(e) => {
                setValueText(e.target.value);
                if (valueError) setValueError(null);
              }}
              error={valueError}
              inputMode="numeric"
              placeholder="42…"
              className={styles.numField}
            />
            <div className={styles.opButtons}>
              <Button compact variant="primary" onClick={handlePush}>
                Push
              </Button>
              <Button compact onClick={handlePop}>
                Pop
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
                label="Build from values (bottom to top)"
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
                onChange={(e) => handleCapSelect(Number(e.target.value))}
              />
              <Button compact onClick={handleRandomize}>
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
      study={STUDY_STACK}
    />
  );
}
