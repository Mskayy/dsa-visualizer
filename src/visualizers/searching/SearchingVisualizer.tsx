import { useCallback, useEffect, useMemo, useState } from 'react';
import { Crosshair, Shuffle, TriangleAlert } from 'lucide-react';
import { traceBinarySearch } from '../../algorithms/searching/binary';
import { traceLinearSearch } from '../../algorithms/searching/linear';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { SelectField, TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Segmented } from '../../components/controls/Segmented';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { ArrayCells } from '../../components/visualizer/ArrayCells';
import type { CellItem } from '../../components/visualizer/ArrayCells';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { binarySearchProgram, linearSearchProgram } from '../../data/cpp/searching';
import { STUDY_BINARY_SEARCH, STUDY_LINEAR_SEARCH } from '../../data/study';
import { useExecution } from '../../hooks/useExecution';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { isSortedAscending, parseInteger } from '../../lib/parseInput';
import { randomInt, randomInts, randomSortedUnique } from '../../lib/random';
import { replaceVariant } from '../../lib/router';
import { useSettings } from '../../lib/settings';
import type { CellRole, PointerMarker } from '../../types/structures';
import type { VisualizerProps } from '../registry';
import styles from './SearchingVisualizer.module.css';

type SearchAlgo = 'linear' | 'binary';

const ALGO_OPTIONS: ReadonlyArray<{ value: SearchAlgo; label: string }> = [
  { value: 'linear', label: 'Linear search' },
  { value: 'binary', label: 'Binary search' },
];

const SIZE_OPTIONS = Array.from({ length: 12 }, (_, k) => ({
  value: k + 5,
  label: `${k + 5}`,
}));

const LINEAR_LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent2', label: 'Checking' },
  { tone: 'success', label: 'Found' },
  { tone: 'muted', label: 'Eliminated' },
];

const BINARY_LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'mid' },
  { tone: 'muted', label: 'Eliminated half' },
  { tone: 'success', label: 'Found' },
];

export default function SearchingVisualizer({ variant }: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();

  const initialAlgo: SearchAlgo = variant === 'binary' ? 'binary' : 'linear';
  const [algo, setAlgo] = useState<SearchAlgo>(initialAlgo);
  const [size, setSize] = useState(9);
  const [values, setValues] = useState<number[]>(() => [40, 10, 30, 20, 50, 70, 60, 80, 25]);
  const [listText, setListText] = useState('40, 10, 30, 20, 50, 70, 60, 80, 25');
  const [targetText, setTargetText] = useState('60');
  const [targetValue, setTargetValue] = useState(60);
  const [targetError, setTargetError] = useState<string | null>(null);

  const exec = useExecution<ReturnType<typeof traceLinearSearch>['final']>(settings.speed);
  const sorted = useMemo(() => isSortedAscending(values), [values]);
  const needsSort = algo === 'binary' && !sorted;

  useEffect(() => {
    setSubtitle(algo === 'binary' ? 'Binary search' : 'Linear search');
    replaceVariant('searching', algo);
  }, [algo, setSubtitle]);

  const buildTrace = useCallback(
    (nextAlgo: SearchAlgo, arr: number[], target: number, autoplay: boolean) => {
      if (nextAlgo === 'binary' && !isSortedAscending(arr)) {
        exec.clear();
        return;
      }
      const trace =
        nextAlgo === 'binary'
          ? traceBinarySearch(arr, target)
          : traceLinearSearch(arr, target);
      exec.load(trace, { autoplay });
    },
    [exec],
  );

  useEffect(() => {
    if (!needsSort) {
      buildTrace(algo, values, targetValue, false);
    } else {
      exec.clear();
    }
    // Load initial trace once per algorithm/input change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algo, values, targetValue, needsSort]);

  const handleResetAll = useCallback(() => {
    setTargetError(null);
    if (!needsSort) {
      exec.reset();
    }
  }, [exec, needsSort]);

  useEffect(() => {
    registerReset(handleResetAll);
    return () => registerReset(null);
  }, [registerReset, handleResetAll]);

  useKeyboardShortcuts({
    onTogglePlay: exec.toggle,
    onStepForward: exec.stepForward,
    onStepBack: exec.stepBack,
    enabled: !needsSort && exec.total > 0,
  });

  const handleRandomize = (nextSize = size, nextAlgo = algo) => {
    const nextVals =
      nextAlgo === 'binary'
        ? randomSortedUnique(nextSize, 1, 99)
        : randomInts(nextSize, 1, 99);
    const nextTarget = nextVals[randomInt(0, nextVals.length - 1)];
    setValues(nextVals);
    setListText(nextVals.join(', '));
    setTargetValue(nextTarget);
    setTargetText(String(nextTarget));
    setTargetError(null);
  };

  const handleLoad = (nextVals: number[]) => {
    setValues(nextVals);
    setListText(nextVals.join(', '));
    setSize(Math.min(16, Math.max(5, nextVals.length)));
  };

  const handleSortFirst = () => {
    const next = values.slice().sort((a, b) => a - b);
    setValues(next);
    setListText(next.join(', '));
  };

  const handleRunSearch = () => {
    const res = parseInteger(targetText, { min: -999, max: 999, label: 'Target' });
    if (!res.ok) {
      setTargetError(res.error);
      return;
    }
    setTargetError(null);
    setTargetValue(res.value);
    if (!needsSort) {
      buildTrace(algo, values, res.value, true);
    }
  };

  const handlePickExisting = () => {
    if (values.length === 0) return;
    const picked = values[randomInt(0, values.length - 1)];
    setTargetText(String(picked));
    setTargetValue(picked);
    setTargetError(null);
  };

  const eventState = exec.event?.state;
  const eliminated = new Set(eventState?.eliminated ?? []);

  const cells: CellItem[] = values.map((v, i) => {
    let role: CellRole = 'default';
    if (eventState?.found === i) {
      role = 'found';
    } else if (eventState?.checking === i) {
      role = algo === 'binary' ? 'active' : 'compare';
    } else if (eliminated.has(i)) {
      role = 'dim';
    }
    return {
      key: i,
      index: i,
      value: v,
      role,
    };
  });

  const pointers: PointerMarker[] = [];
  if (algo === 'linear') {
    if (eventState?.checking !== undefined) {
      pointers.push({ label: 'i', index: eventState.checking, side: 'bottom', tone: 'accent2' });
    }
  } else if (eventState) {
    if (eventState.low !== undefined && eventState.low >= 0 && eventState.low < values.length) {
      pointers.push({ label: 'low', index: eventState.low, side: 'bottom', tone: 'muted' });
    }
    if (eventState.mid !== undefined && eventState.mid >= 0 && eventState.mid < values.length) {
      pointers.push({ label: 'mid', index: eventState.mid, side: 'top', tone: 'accent' });
    }
    if (eventState.high !== undefined && eventState.high >= 0 && eventState.high < values.length) {
      pointers.push({ label: 'high', index: eventState.high, side: 'bottom', tone: 'muted' });
    }
  }

  const resultLabel =
    eventState?.found !== undefined
      ? `Found at ${eventState.found}`
      : exec.event?.kind === 'notFound'
        ? 'Not found'
        : '—';

  const metrics =
    algo === 'binary'
      ? [
          { label: 'Comparisons', value: eventState?.comparisons ?? 0 },
          { label: 'low', value: eventState?.low ?? '—' },
          { label: 'high', value: eventState?.high ?? '—' },
          { label: 'mid', value: eventState?.mid ?? '—' },
          { label: 'Result', value: resultLabel },
        ]
      : [
          { label: 'Comparisons', value: eventState?.comparisons ?? 0 },
          { label: 'Target', value: targetValue },
          { label: 'Result', value: resultLabel },
        ];

  const status = needsSort
    ? {
        kind: 'info' as const,
        description: 'Sort the array first to run binary search, or switch to linear search.',
      }
    : exec.event
      ? { kind: exec.event.kind, description: exec.event.description }
      : {
          kind: 'info' as const,
          description: 'Enter a target value and press Search or Play.',
        };

  return (
    <VisualizerShell
      toolbar={
        <Segmented
          label="Search algorithm"
          value={algo}
          options={ALGO_OPTIONS}
          onChange={(next) => {
            setAlgo(next);
          }}
        />
      }
      stage={
        <ArrayCells cells={cells} pointers={pointers} label="Search array" />
      }
      extraBelowStage={
        needsSort ? (
          <div className={styles.notice} role="alert">
            <div className={styles.noticeContent}>
              <TriangleAlert size={16} className={styles.noticeIcon} aria-hidden="true" />
              <span>
                Binary search only works on sorted data, because each step throws away half the
                array. This array isn’t sorted.
              </span>
            </div>
            <Button variant="primary" compact onClick={handleSortFirst}>
              Sort the array first
            </Button>
          </div>
        ) : null
      }
      legend={algo === 'binary' ? BINARY_LEGEND : LINEAR_LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="Array input">
            <div className={styles.row}>
              <NumberListForm
                label="Values (up to 16 numbers)"
                value={listText}
                onValueChange={setListText}
                options={{ min: -999, max: 999, minCount: 1, maxCount: 16 }}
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
                  handleRandomize(next, algo);
                }}
              />
              <Button compact onClick={() => handleRandomize(size, algo)}>
                <Shuffle size={14} aria-hidden="true" />
                <span>Randomize</span>
              </Button>
            </div>
          </ControlGroup>

          <ControlGroup title="Search target" row>
            <TextField
              label="Target"
              value={targetText}
              onChange={(e) => {
                setTargetText(e.target.value);
                if (targetError) setTargetError(null);
              }}
              error={targetError}
              inputMode="numeric"
              placeholder="60…"
              className={styles.numField}
            />
            <Button compact onClick={handlePickExisting}>
              <Crosshair size={14} aria-hidden="true" />
              <span>Pick a value</span>
            </Button>
            <Button
              variant="primary"
              compact
              disabled={needsSort}
              title={needsSort ? 'Sort the array first to run binary search' : undefined}
              onClick={handleRunSearch}
            >
              Search
            </Button>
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
          disabledReason={needsSort ? 'Sort the array first to run binary search' : null}
        />
      }
      program={algo === 'binary' ? binarySearchProgram : linearSearchProgram}
      activeLine={exec.event?.line ?? null}
      study={algo === 'binary' ? STUDY_BINARY_SEARCH : STUDY_LINEAR_SEARCH}
    />
  );
}
