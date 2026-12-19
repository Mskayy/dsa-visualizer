import { useCallback, useEffect, useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  createDLLState,
  DLL_MAX_NODES,
  traceDLLBackward,
  traceDLLDeleteBeginning,
  traceDLLDeleteEnd,
  traceDLLDeletePosition,
  traceDLLForward,
  traceDLLInsertBeginning,
  traceDLLInsertEnd,
  traceDLLInsertPosition,
} from '../../algorithms/linked-list/doubly';
import { chainIds } from '../../algorithms/linked-list/singly';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { doublyLinkedListProgram } from '../../data/cpp/doublyLinkedList';
import { STUDY_DLL } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { randomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import { LinkedListStage } from '../linked-list-shared/LinkedListStage';
import type { VisualizerProps } from '../registry';
import styles from '../singly-linked-list/SinglyLinkedListVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'Active / updated link' },
  { tone: 'accent2', label: 'prev link' },
  { tone: 'muted', label: 'next link' },
];

export default function DoublyLinkedListVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();

  const [valueText, setValueText] = useState('25');
  const [posText, setPosText] = useState('2');
  const [valueError, setValueError] = useState<string | null>(null);
  const [posError, setPosError] = useState<string | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);

  const ops = useStructureOps(() => createDLLState([10, 20, 30, 40]), settings.speed);
  const { resetToOriginal, exec, state, run, rebuild, committed } = ops;

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setValueError(null);
    setPosError(null);
    setLimitError(null);
    setSubtitle('Two-way pointer chain');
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

  const validateValue = (): number | null => {
    const res = parseInteger(valueText, { min: -999, max: 999, label: 'Value' });
    if (!res.ok) {
      setValueError(res.error);
      return null;
    }
    setValueError(null);
    return res.value;
  };

  const validatePos = (): number | null => {
    const res = parseInteger(posText, { min: 0, max: 20, label: 'Position' });
    if (!res.ok) {
      setPosError(res.error);
      return null;
    }
    setPosError(null);
    return res.value;
  };

  const ensureRoom = (): boolean => {
    if (chainIds(committed).length >= DLL_MAX_NODES) {
      setLimitError(`This lab keeps up to ${DLL_MAX_NODES} nodes so both pointer tracks stay readable.`);
      return false;
    }
    setLimitError(null);
    return true;
  };

  const nodeCount = chainIds(state).length;

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description: 'Every node holds both prev and next pointers. Watch all four links update during middle inserts.',
      };

  const metrics = [
    { label: 'Nodes', value: `${nodeCount} / ${DLL_MAX_NODES}` },
    { label: 'Step', value: exec.total > 0 ? `${exec.index + 1} / ${exec.total}` : '—' },
  ];

  return (
    <VisualizerShell
      stage={
        <LinkedListStage
          state={state}
          doubly
          label="Doubly linked list nodes with prev and next pointers"
        />
      }
      extraBelowStage={
        <>
          {limitError ? (
            <p className={styles.limitMsg} role="alert">
              {limitError}
            </p>
          ) : null}
          {state.output.length > 0 ? (
            <div className={styles.outputBar} aria-live="polite">
              <span>Output:</span>
              <span className={styles.outputVal}>{state.output.join(' <-> ')} &lt;-&gt; NULL</span>
            </div>
          ) : null}
        </>
      }
      legend={LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="Insert & delete">
            <div className={styles.row}>
              <TextField
                label="Value"
                value={valueText}
                onChange={(e) => {
                  setValueText(e.target.value);
                  if (valueError) setValueError(null);
                }}
                error={valueError}
                inputMode="numeric"
                placeholder="25…"
                className={styles.numField}
              />
              <TextField
                label="Position"
                value={posText}
                onChange={(e) => {
                  setPosText(e.target.value);
                  if (posError) setPosError(null);
                }}
                error={posError}
                hint="0 = first node"
                inputMode="numeric"
                placeholder="2…"
                className={styles.numField}
              />
              <div className={styles.opButtons}>
                <Button
                  compact
                  variant="primary"
                  onClick={() => {
                    const v = validateValue();
                    if (v === null || !ensureRoom()) return;
                    run((c) => traceDLLInsertBeginning(c, v));
                    setSubtitle(`insertAtBeginning(${v})`);
                  }}
                >
                  Insert head
                </Button>
                <Button
                  compact
                  onClick={() => {
                    const v = validateValue();
                    if (v === null || !ensureRoom()) return;
                    run((c) => traceDLLInsertEnd(c, v));
                    setSubtitle(`insertAtEnd(${v})`);
                  }}
                >
                  Insert end
                </Button>
                <Button
                  compact
                  onClick={() => {
                    const v = validateValue();
                    const p = validatePos();
                    if (v === null || p === null || !ensureRoom()) return;
                    run((c) => traceDLLInsertPosition(c, p, v));
                    setSubtitle(`insertAtPosition(${p}, ${v})`);
                  }}
                >
                  Insert pos
                </Button>
              </div>
            </div>

            <div className={styles.opButtons}>
              <Button
                compact
                onClick={() => {
                  setLimitError(null);
                  run((c) => traceDLLDeleteBeginning(c));
                  setSubtitle('deleteAtBeginning()');
                }}
              >
                Delete head
              </Button>
              <Button
                compact
                onClick={() => {
                  setLimitError(null);
                  run((c) => traceDLLDeleteEnd(c));
                  setSubtitle('deleteAtEnd()');
                }}
              >
                Delete end
              </Button>
              <Button
                compact
                onClick={() => {
                  setLimitError(null);
                  const p = validatePos();
                  if (p === null) return;
                  run((c) => traceDLLDeletePosition(c, p));
                  setSubtitle(`deleteAtPosition(${p})`);
                }}
              >
                Delete pos
              </Button>
              <Button
                compact
                onClick={() => {
                  run((c) => traceDLLForward(c));
                  setSubtitle('traverseForward()');
                }}
              >
                Forward
              </Button>
              <Button
                compact
                onClick={() => {
                  run((c) => traceDLLBackward(c));
                  setSubtitle('traverseBackward()');
                }}
              >
                Backward
              </Button>
            </div>
          </ControlGroup>

          <ControlGroup title="Setup">
            <div className={styles.row}>
              <NumberListForm
                label={`Build from values (up to ${DLL_MAX_NODES})`}
                placeholder="10, 20, 30, 40…"
                buttonLabel="Build"
                options={{ min: -999, max: 999, minCount: 0, maxCount: DLL_MAX_NODES }}
                onLoad={(vals) => {
                  setLimitError(null);
                  rebuild(createDLLState(vals));
                  setSubtitle(`Built ${vals.length} node(s)`);
                }}
              />
              <Button
                compact
                onClick={() => {
                  setLimitError(null);
                  rebuild(createDLLState(randomInts(4, 1, 99)));
                  setSubtitle('Randomized 4 nodes');
                }}
              >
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
      program={doublyLinkedListProgram}
      activeLine={exec.event?.line ?? null}
      study={STUDY_DLL}
    />
  );
}
