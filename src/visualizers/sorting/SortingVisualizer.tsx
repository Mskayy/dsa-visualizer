import { useCallback, useEffect, useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { SORT_ALGORITHMS, SORT_ALGO_MAP } from '../../algorithms/sorting';
import type { SortAlgoId } from '../../algorithms/sorting';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { SelectField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Segmented } from '../../components/controls/Segmented';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { Bars } from '../../components/visualizer/Bars';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { useExecution } from '../../hooks/useExecution';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { randomInts } from '../../lib/random';
import { replaceVariant } from '../../lib/router';
import { useSettings } from '../../lib/settings';
import type { SortState } from '../../types/structures';
import type { VisualizerProps } from '../registry';
import { MergeBuffers } from './MergeBuffers';
import styles from './SortingVisualizer.module.css';

const ALGO_OPTIONS = SORT_ALGORITHMS.map((a) => ({
  value: a.id,
  label: a.shortLabel,
}));

const SIZE_OPTIONS = Array.from({ length: 20 }, (_, k) => ({
  value: k + 5,
  label: `${k + 5}`,
}));

const BASE_LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent2', label: 'Comparing' },
  { tone: 'accent', label: 'Swapping / writing' },
  { tone: 'done', label: 'Sorted' },
];

const QUICK_LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'pivot', label: 'Pivot' },
  { tone: 'accent2', label: 'Comparing / < pivot' },
  { tone: 'accent', label: 'Swapping' },
  { tone: 'done', label: 'Sorted' },
];

const SELECTION_LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent3', label: 'Current min' },
  { tone: 'accent2', label: 'Scanning' },
  { tone: 'accent', label: 'Swapping' },
  { tone: 'done', label: 'Sorted' },
];

const DEFAULT_VALUES = [40, 10, 75, 30, 60, 20, 90, 50, 15, 65];

export default function SortingVisualizer({ variant }: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();
  const isSmallScreen = useMediaQuery('(max-width: 600px)');

  const initialAlgo: SortAlgoId =
    variant && SORT_ALGO_MAP.has(variant as SortAlgoId) ? (variant as SortAlgoId) : 'bubble';

  const [algoId, setAlgoId] = useState<SortAlgoId>(initialAlgo);
  const [size, setSize] = useState(() => (isSmallScreen ? 8 : 10));
  const [values, setValues] = useState<number[]>(() =>
    isSmallScreen ? DEFAULT_VALUES.slice(0, 8) : DEFAULT_VALUES,
  );
  const [listText, setListText] = useState(() =>
    (isSmallScreen ? DEFAULT_VALUES.slice(0, 8) : DEFAULT_VALUES).join(', '),
  );

  const meta = SORT_ALGO_MAP.get(algoId) ?? SORT_ALGORITHMS[0];
  const exec = useExecution<SortState>(settings.speed);

  const trace = useMemo(() => meta.run(values), [meta, values]);

  useEffect(() => {
    setSubtitle(meta.label);
    replaceVariant('sorting', meta.id);
  }, [meta.id, meta.label, setSubtitle]);

  useEffect(() => {
    exec.load(trace, { autoplay: false });
    // Load the new trace whenever algorithm or input values change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trace]);

  const handleResetAll = useCallback(() => {
    exec.reset();
  }, [exec]);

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

  const handleRandomize = (nextSize = size) => {
    const nextVals = randomInts(nextSize, 5, 99);
    setValues(nextVals);
    setListText(nextVals.join(', '));
  };

  const handleLoad = (nextVals: number[]) => {
    setValues(nextVals);
    setListText(nextVals.join(', '));
    setSize(Math.min(24, Math.max(5, nextVals.length)));
  };

  const state = exec.event?.state ?? trace.events[0].state;
  const currentMetrics = exec.event?.metrics ?? { comparisons: 0, swaps: 0, writes: 0 };

  const legend =
    algoId === 'quick'
      ? QUICK_LEGEND
      : algoId === 'selection'
        ? SELECTION_LEGEND
        : BASE_LEGEND;

  const metrics = [
    { label: 'Comparisons', value: currentMetrics.comparisons },
    { label: 'Swaps', value: currentMetrics.swaps },
    { label: 'Array writes', value: currentMetrics.writes },
    { label: 'Step', value: `${exec.index + 1} / ${Math.max(exec.total, 1)}` },
  ];

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : { kind: 'info' as const, description: `Ready: ${meta.label}. Press Play or Step.` };

  return (
    <VisualizerShell
      toolbar={
        <div className={styles.toolbar}>
          <Segmented
            label="Sorting algorithm"
            value={algoId}
            options={ALGO_OPTIONS}
            onChange={(next) => setAlgoId(next)}
          />
          {state.callStack && state.callStack.length > 0 ? (
            <span className={styles.callStack} title={state.callStack.join(' › ')}>
              {state.callStack.join(' › ')}
            </span>
          ) : null}
        </div>
      }
      stage={
        <Bars
          values={state.values}
          ids={state.ids}
          roles={state.roles}
          sorted={state.sorted}
          pointers={state.pointers}
          range={state.range}
          hole={state.hole}
          floating={state.floating}
          keyMode={meta.keyMode}
        />
      }
      extraBelowStage={
        <>
          {state.buffers ? <MergeBuffers buffers={state.buffers} /> : null}
          <div className={styles.complexity} aria-label="Time and space complexity">
            <span>
              <strong>Best:</strong> <code>{meta.complexity.best}</code>
            </span>
            <span>
              <strong>Average:</strong> <code>{meta.complexity.avg}</code>
            </span>
            <span>
              <strong>Worst:</strong> <code>{meta.complexity.worst}</code>
            </span>
            <span>
              <strong>Space:</strong> <code>{meta.complexity.space}</code>
            </span>
          </div>
        </>
      }
      legend={legend}
      status={status}
      metrics={metrics}
      controls={
        <ControlGroup title="Array input">
          <div className={styles.row}>
            <NumberListForm
              label="Custom array (2 to 24 values, 0 to 999)"
              value={listText}
              onValueChange={setListText}
              options={{ min: 0, max: 999, minCount: 2, maxCount: 24 }}
              onLoad={handleLoad}
            />
            <SelectField
              label="Size"
              value={size}
              options={SIZE_OPTIONS}
              className={styles.sizeField}
              onChange={(e) => {
                const next = Number(e.target.value);
                setSize(next);
                handleRandomize(next);
              }}
            />
            <Button compact onClick={() => handleRandomize(size)}>
              <Shuffle size={14} aria-hidden="true" />
              <span>Randomize</span>
            </Button>
          </div>
        </ControlGroup>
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
      program={meta.program}
      activeLine={exec.event?.line ?? null}
      study={meta.study}
    />
  );
}
