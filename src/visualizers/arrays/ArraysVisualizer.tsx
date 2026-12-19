import { useCallback, useEffect, useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  createArrayState,
  traceArrayAccess,
  traceArrayDelete,
  traceArrayInsert,
  traceArraySearch,
  traceArrayTraverse,
  traceArrayUpdate,
} from '../../algorithms/arrays/operations';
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
import { arraysProgram, ARRAY_CAPACITY } from '../../data/cpp/arrays';
import { STUDY_ARRAYS } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { randomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import type { VisualizerProps } from '../registry';
import styles from './ArraysVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'Active / shifted' },
  { tone: 'accent2', label: 'Checking' },
  { tone: 'success', label: 'Found' },
  { tone: 'danger', label: 'Deleting' },
  { tone: 'used', label: 'Unused capacity' },
];

const SIZE_OPTIONS = Array.from({ length: 10 }, (_, k) => ({
  value: k + 3,
  label: `${k + 3}`,
}));

export default function ArraysVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();

  const [size, setSize] = useState(6);
  const [listText, setListText] = useState('40, 10, 30, 20, 50, 15');
  const [indexText, setIndexText] = useState('2');
  const [valueText, setValueText] = useState('99');
  const [indexError, setIndexError] = useState<string | null>(null);
  const [valueError, setValueError] = useState<string | null>(null);

  const ops = useStructureOps(
    () => createArrayState([40, 10, 30, 20, 50, 15]),
    settings.speed,
  );

  const { resetToOriginal, exec, state, run, rebuild } = ops;

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setIndexError(null);
    setValueError(null);
    setSubtitle('Contiguous fixed array');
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

  const validateIndex = (allowEnd: boolean): number | null => {
    const max = allowEnd ? ARRAY_CAPACITY : ARRAY_CAPACITY - 1;
    const res = parseInteger(indexText, { min: -1, max, label: 'Index' });
    if (!res.ok) {
      setIndexError(res.error);
      return null;
    }
    setIndexError(null);
    return res.value;
  };

  const validateValue = (): number | null => {
    const res = parseInteger(valueText, { min: -999, max: 999, label: 'Value' });
    if (!res.ok) {
      setValueError(res.error);
      return null;
    }
    setValueError(null);
    return res.value;
  };

  const handleLoad = (values: number[]) => {
    rebuild(createArrayState(values));
    setSize(Math.min(12, Math.max(3, values.length)));
    setListText(values.join(', '));
    setSubtitle(`Loaded ${values.length} elements`);
  };

  const handleRandomize = (nextSize = size) => {
    const vals = randomInts(nextSize, 1, 99);
    rebuild(createArrayState(vals));
    setListText(vals.join(', '));
    setSubtitle(`Randomized ${nextSize} elements`);
  };

  const handleAccess = () => {
    const idx = validateIndex(false);
    if (idx === null) return;
    run((curr) => traceArrayAccess(curr, idx));
    setSubtitle(`access(${idx})`);
  };

  const handleUpdate = () => {
    const idx = validateIndex(false);
    const val = validateValue();
    if (idx === null || val === null) return;
    run((curr) => traceArrayUpdate(curr, idx, val));
    setSubtitle(`update(${idx}, ${val})`);
  };

  const handleInsert = () => {
    const idx = validateIndex(true);
    const val = validateValue();
    if (idx === null || val === null) return;
    run((curr) => traceArrayInsert(curr, idx, val));
    setSubtitle(`insertAt(${idx}, ${val})`);
  };

  const handleDelete = () => {
    const idx = validateIndex(false);
    if (idx === null) return;
    run((curr) => traceArrayDelete(curr, idx));
    setSubtitle(`deleteAt(${idx})`);
  };

  const handleTraverse = () => {
    setIndexError(null);
    setValueError(null);
    run((curr) => traceArrayTraverse(curr));
    setSubtitle('traverse()');
  };

  const handleSearch = () => {
    setIndexError(null);
    const val = validateValue();
    if (val === null) return;
    run((curr) => traceArraySearch(curr, val));
    setSubtitle(`search(${val})`);
  };

  const cells: CellItem[] = [];
  for (let i = 0; i < state.capacity; i++) {
    if (i < state.values.length) {
      cells.push({
        key: state.ids[i],
        index: i,
        value: state.values[i],
        role: state.roles[i] ?? 'default',
      });
    } else {
      cells.push({
        key: `empty-${i}`,
        index: i,
        value: null,
        role: 'empty',
      });
    }
  }

  const pointers = state.pointer
    ? [{ label: state.pointer.label, index: state.pointer.index, side: 'bottom' as const }]
    : [];

  const metrics = [
    { label: 'Size', value: `${state.values.length} / ${state.capacity}` },
    { label: 'Comparisons', value: exec.event?.metrics?.comparisons ?? 0 },
    { label: 'Writes', value: exec.event?.metrics?.writes ?? 0 },
  ];

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description:
          'Pick an operation below or enter custom values. Unused capacity slots remain dashed on the right.',
      };

  return (
    <VisualizerShell
      stage={
        <ArrayCells
          cells={cells}
          pointers={pointers}
          label="Fixed-capacity array slots"
        />
      }
      extraBelowStage={
        state.output.length > 0 ? (
          <div className={styles.outputBar} aria-live="polite">
            <span className={styles.outputLabel}>Output:</span>
            <span className={styles.outputVal}>{state.output.join(' ')}</span>
          </div>
        ) : null
      }
      legend={LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="Array input">
            <div className={styles.opRow}>
              <NumberListForm
                label="Custom values (0 to 999)"
                value={listText}
                onValueChange={setListText}
                options={{ min: -999, max: 999, minCount: 0, maxCount: ARRAY_CAPACITY }}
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

          <ControlGroup title="Operations">
            <div className={styles.opRow}>
              <TextField
                label="Index"
                value={indexText}
                onChange={(e) => {
                  setIndexText(e.target.value);
                  if (indexError) setIndexError(null);
                }}
                error={indexError}
                inputMode="numeric"
                placeholder="0…"
                className={styles.numField}
              />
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
                <Button compact onClick={handleAccess}>
                  Access
                </Button>
                <Button compact onClick={handleUpdate}>
                  Update
                </Button>
                <Button compact variant="primary" onClick={handleInsert}>
                  Insert
                </Button>
                <Button compact onClick={handleDelete}>
                  Delete
                </Button>
                <Button compact onClick={handleTraverse}>
                  Traverse
                </Button>
                <Button compact onClick={handleSearch}>
                  Search
                </Button>
              </div>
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
      program={arraysProgram}
      activeLine={exec.event?.line ?? null}
      study={STUDY_ARRAYS}
    />
  );
}
