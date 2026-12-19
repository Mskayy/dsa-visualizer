import { useCallback, useEffect, useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  chainIds,
  createSLLState,
  SLL_MAX_NODES,
  traceSLLDeleteBeginning,
  traceSLLDeleteEnd,
  traceSLLDeletePosition,
  traceSLLInsertBeginning,
  traceSLLInsertEnd,
  traceSLLInsertPosition,
  traceSLLSearch,
  traceSLLTraverse,
} from '../../algorithms/linked-list/singly';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { singlyLinkedListProgram } from '../../data/cpp/singlyLinkedList';
import { STUDY_SLL } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { randomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import { LinkedListStage } from '../linked-list-shared/LinkedListStage';
import type { VisualizerProps } from '../registry';
import styles from './SinglyLinkedListVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'Active node / updated next' },
  { tone: 'accent2', label: 'temp pointer' },
  { tone: 'success', label: 'Found' },
];

export default function SinglyLinkedListVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();

  const [valueText, setValueText] = useState('25');
  const [posText, setPosText] = useState('2');
  const [valueError, setValueError] = useState<string | null>(null);
  const [posError, setPosError] = useState<string | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);

  const ops = useStructureOps(() => createSLLState([10, 20, 30, 40]), settings.speed);
  const { resetToOriginal, exec, state, run, rebuild, committed } = ops;

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setValueError(null);
    setPosError(null);
    setLimitError(null);
    setSubtitle('One-way pointer chain');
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
    if (chainIds(committed).length >= SLL_MAX_NODES) {
      setLimitError(`This lab keeps up to ${SLL_MAX_NODES} nodes so every pointer stays readable.`);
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
        description: 'Insert or delete nodes to watch how head and next pointers are rewired.',
      };

  const metrics = [
    { label: 'Nodes', value: `${nodeCount} / ${SLL_MAX_NODES}` },
    { label: 'Step', value: exec.total > 0 ? `${exec.index + 1} / ${exec.total}` : '—' },
  ];

  return (
    <VisualizerShell
      stage={<LinkedListStage state={state} label="Singly linked list nodes and next pointers" />}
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
              <span className={styles.outputVal}>{state.output.join(' -> ')} -&gt; NULL</span>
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
                    run((c) => traceSLLInsertBeginning(c, v));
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
                    run((c) => traceSLLInsertEnd(c, v));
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
                    run((c) => traceSLLInsertPosition(c, p, v));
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
                  run((c) => traceSLLDeleteBeginning(c));
                  setSubtitle('deleteAtBeginning()');
                }}
              >
                Delete head
              </Button>
              <Button
                compact
                onClick={() => {
                  setLimitError(null);
                  run((c) => traceSLLDeleteEnd(c));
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
                  run((c) => traceSLLDeletePosition(c, p));
                  setSubtitle(`deleteAtPosition(${p})`);
                }}
              >
                Delete pos
              </Button>
              <Button
                compact
                onClick={() => {
                  const v = validateValue();
                  if (v === null) return;
                  run((c) => traceSLLSearch(c, v));
                  setSubtitle(`search(${v})`);
                }}
              >
                Search
              </Button>
              <Button
                compact
                onClick={() => {
                  run((c) => traceSLLTraverse(c));
                  setSubtitle('traverse()');
                }}
              >
                Traverse
              </Button>
            </div>
          </ControlGroup>

          <ControlGroup title="Setup">
            <div className={styles.row}>
              <NumberListForm
                label={`Build from values (up to ${SLL_MAX_NODES})`}
                placeholder="10, 20, 30, 40…"
                buttonLabel="Build"
                options={{ min: -999, max: 999, minCount: 0, maxCount: SLL_MAX_NODES }}
                onLoad={(vals) => {
                  setLimitError(null);
                  rebuild(createSLLState(vals));
                  setSubtitle(`Built ${vals.length} node(s)`);
                }}
              />
              <Button
                compact
                onClick={() => {
                  setLimitError(null);
                  rebuild(createSLLState(randomInts(4, 1, 99)));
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
      program={singlyLinkedListProgram}
      activeLine={exec.event?.line ?? null}
      study={STUDY_SLL}
    />
  );
}
