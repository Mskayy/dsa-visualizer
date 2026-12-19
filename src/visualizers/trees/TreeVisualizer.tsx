import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { motion } from 'motion/react';
import { Maximize2, Shuffle, ZoomIn, ZoomOut } from 'lucide-react';
import {
  BST_MAX_DEPTH,
  BST_MAX_NODES,
  bstDepth,
  bstNodeCount,
  createBSTState,
  traceBSTDelete,
  traceBSTInsert,
  traceBSTSearch,
  traceBSTTraversal,
} from '../../algorithms/trees/bst';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { TextField } from '../../components/controls/Field';
import { NumberListForm } from '../../components/controls/NumberListForm';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { StageEmpty } from '../../components/visualizer/StageEmpty';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { bstProgram } from '../../data/cpp/bst';
import { STUDY_BST } from '../../data/study';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStructureOps } from '../../hooks/useStructureOps';
import { parseInteger } from '../../lib/parseInput';
import { uniqueRandomInts } from '../../lib/random';
import { useSettings } from '../../lib/settings';
import type { VisualizerProps } from '../registry';
import { computeTreeLayout } from './treeLayout';
import styles from './TreeVisualizer.module.css';

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'Current node' },
  { tone: 'accent2', label: 'Successor' },
  { tone: 'success', label: 'Found / inserted' },
  { tone: 'danger', label: 'Removing' },
];

export default function TreeVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();
  const reducedMotion = useReducedMotion();

  const [valueText, setValueText] = useState('35');
  const [valueError, setValueError] = useState<string | null>(null);
  const [traversalLabel, setTraversalLabel] = useState('Output');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panAnchorRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);

  const clampZoom = (z: number) => Math.max(0.6, Math.min(2.4, Number(z.toFixed(2))));

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const ops = useStructureOps(
    () => createBSTState([50, 30, 70, 20, 40, 60, 80]),
    settings.speed,
  );
  const { resetToOriginal, exec, state, run, rebuild } = ops;

  const handleResetAll = useCallback(() => {
    resetToOriginal();
    setValueError(null);
    setTraversalLabel('Output');
    handleResetView();
    setSubtitle('Binary search tree');
  }, [resetToOriginal, handleResetView, setSubtitle]);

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
    const res = parseInteger(valueText, { min: 1, max: 99, label: 'Value' });
    if (!res.ok) {
      setValueError(res.error);
      return null;
    }
    setValueError(null);
    return res.value;
  };

  const layout = useMemo(() => computeTreeLayout(state), [state]);
  const vbW = layout.width / zoom;
  const vbH = layout.height / zoom;
  const vbX = (layout.width - vbW) / 2 - pan.x;
  const vbY = (layout.height - vbH) / 2 - pan.y;

  const scaleFactor = () => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { sx: 1, sy: 1 };
    return { sx: vbW / rect.width, sy: vbH / rect.height };
  };

  const handleStagePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      panAnchorRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      setIsPanning(true);
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = { dist: Math.max(dist, 1), zoom };
      panAnchorRef.current = null;
    }
  };

  const handleStagePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      setZoom(clampZoom((pinchRef.current.zoom * dist) / pinchRef.current.dist));
    } else if (pointersRef.current.size === 1 && panAnchorRef.current) {
      const { sx, sy } = scaleFactor();
      const dx = (e.clientX - panAnchorRef.current.x) * sx;
      const dy = (e.clientY - panAnchorRef.current.y) * sy;
      setPan({ x: panAnchorRef.current.panX + dx, y: panAnchorRef.current.panY + dy });
    }
  };

  const handleStagePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      panAnchorRef.current = null;
      setIsPanning(false);
    } else if (pointersRef.current.size === 1) {
      const [only] = Array.from(pointersRef.current.values());
      panAnchorRef.current = { x: only.x, y: only.y, panX: pan.x, panY: pan.y };
    }
  };

  const handleWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom((z) => clampZoom(z + delta));
  };

  const pathSet = new Set(state.path);
  const nodeCount = bstNodeCount(state);
  const depth = bstDepth(state);

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description:
          'Insert, search, or delete values (1 to 99). Try deleting 30 or 50 to see inorder successor replacement.',
      };

  const metrics = [
    { label: 'Nodes', value: `${nodeCount} / ${BST_MAX_NODES}` },
    { label: 'Levels', value: `${depth} / ${BST_MAX_DEPTH}` },
    { label: 'Step', value: exec.total > 0 ? `${exec.index + 1} / ${exec.total}` : '—' },
  ];

  return (
    <VisualizerShell
      stage={
        layout.nodes.length === 0 ? (
          <StageEmpty
            title="Tree is empty"
            description="root points to NULL. Insert a value between 1 and 99 to create the root node."
          />
        ) : (
          <div className={styles.stageWrap}>
            <div className={styles.zoomBar} role="group" aria-label="Tree zoom controls">
              <Button
                compact
                iconOnly
                variant="ghost"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => clampZoom(z - 0.2))}
              >
                <ZoomOut size={14} aria-hidden="true" />
              </Button>
              <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
              <Button
                compact
                iconOnly
                variant="ghost"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => clampZoom(z + 0.2))}
              >
                <ZoomIn size={14} aria-hidden="true" />
              </Button>
              <Button
                compact
                iconOnly
                variant="ghost"
                aria-label="Reset tree view"
                onClick={handleResetView}
              >
                <Maximize2 size={13} aria-hidden="true" />
              </Button>
            </div>
            <div className={styles.stage}>
              <svg
                ref={svgRef}
                viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
                className={isPanning ? `${styles.svg} ${styles.svgDragging}` : styles.svg}
                role="img"
                aria-label={`Binary search tree with ${nodeCount} nodes`}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                onWheel={handleWheel}
              >
              {layout.edges.map((e) => (
                <motion.line
                  key={`edge-${e.childId}`}
                  initial={false}
                  animate={{ x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 }}
                  transition={reducedMotion ? { duration: 0.01 } : { duration: 0.25 }}
                  className={
                    pathSet.has(e.childId)
                      ? `${styles.edge} ${styles.edgePath}`
                      : styles.edge
                  }
                />
              ))}

              {layout.nodes.map((node) => {
                const isCurrent = state.current === node.id;
                const isFound = state.found === node.id;
                const isSucc = state.successor === node.id;
                const isRemoving = state.removing === node.id;
                const isOnPath = pathSet.has(node.id);

                const circleCls = isRemoving
                  ? `${styles.nodeCircle} ${styles.nodeRemoving}`
                  : isSucc
                    ? `${styles.nodeCircle} ${styles.nodeSuccessor}`
                    : isFound
                      ? `${styles.nodeCircle} ${styles.nodeFound}`
                      : isCurrent
                        ? `${styles.nodeCircle} ${styles.nodeCurrent}`
                        : isOnPath
                          ? `${styles.nodeCircle} ${styles.nodePath}`
                          : styles.nodeCircle;

                return (
                  <motion.g
                    key={node.id}
                    initial={false}
                    animate={{ x: node.x, y: node.y }}
                    transition={
                      reducedMotion
                        ? { duration: 0.01 }
                        : { type: 'spring', stiffness: 360, damping: 32 }
                    }
                  >
                    <circle cx={0} cy={0} r={20} className={circleCls} />
                    <text
                      x={0}
                      y={0}
                      className={
                        isCurrent && !isFound && !isRemoving && !isSucc
                          ? `${styles.nodeLabel} ${styles.nodeLabelCurrent}`
                          : styles.nodeLabel
                      }
                    >
                      {node.value}
                    </text>
                  </motion.g>
                );
              })}
            </svg>
            </div>
          </div>
        )
      }
      extraBelowStage={
        state.output.length > 0 ? (
          <div className={styles.outputBar} aria-live="polite">
            <span>{traversalLabel}:</span>
            <span className={styles.outputVal}>{state.output.join(' ')}</span>
          </div>
        ) : null
      }
      legend={LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="BST operations & traversals">
            <div className={styles.row}>
              <TextField
                label="Value (1 to 99)"
                value={valueText}
                onChange={(e) => {
                  setValueText(e.target.value);
                  if (valueError) setValueError(null);
                }}
                error={valueError}
                inputMode="numeric"
                placeholder="35…"
                className={styles.numField}
              />
              <div className={styles.opButtons}>
                <Button
                  compact
                  variant="primary"
                  onClick={() => {
                    const v = validateValue();
                    if (v === null) return;
                    setTraversalLabel('Output');
                    run((c) => traceBSTInsert(c, v));
                    setSubtitle(`insert(${v})`);
                  }}
                >
                  Insert
                </Button>
                <Button
                  compact
                  onClick={() => {
                    const v = validateValue();
                    if (v === null) return;
                    setTraversalLabel('Output');
                    run((c) => traceBSTSearch(c, v));
                    setSubtitle(`search(${v})`);
                  }}
                >
                  Search
                </Button>
                <Button
                  compact
                  onClick={() => {
                    const v = validateValue();
                    if (v === null) return;
                    setTraversalLabel('Output');
                    run((c) => traceBSTDelete(c, v));
                    setSubtitle(`deleteNode(${v})`);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>

            <div className={styles.opButtons}>
              <Button
                compact
                onClick={() => {
                  setTraversalLabel('Inorder (sorted)');
                  run((c) => traceBSTTraversal(c, 'inorder'));
                  setSubtitle('inorder(root)');
                }}
              >
                Inorder
              </Button>
              <Button
                compact
                onClick={() => {
                  setTraversalLabel('Preorder');
                  run((c) => traceBSTTraversal(c, 'preorder'));
                  setSubtitle('preorder(root)');
                }}
              >
                Preorder
              </Button>
              <Button
                compact
                onClick={() => {
                  setTraversalLabel('Postorder');
                  run((c) => traceBSTTraversal(c, 'postorder'));
                  setSubtitle('postorder(root)');
                }}
              >
                Postorder
              </Button>
            </div>
          </ControlGroup>

          <ControlGroup title="Setup">
            <div className={styles.row}>
              <NumberListForm
                label="Build from unique values (1 to 99)"
                placeholder="50, 30, 70, 20, 40…"
                buttonLabel="Build"
                options={{
                  min: 1,
                  max: 99,
                  minCount: 0,
                  maxCount: BST_MAX_NODES,
                  unique: true,
                  uniqueMessage: 'Each value can appear only once in a BST.',
                }}
                onLoad={(vals) => {
                  setTraversalLabel('Output');
                  rebuild(createBSTState(vals));
                  setSubtitle(`Built ${vals.length} node(s)`);
                }}
              />
              <Button
                compact
                onClick={() => {
                  setTraversalLabel('Output');
                  rebuild(createBSTState(uniqueRandomInts(7, 5, 95)));
                  setSubtitle('Randomized 7 nodes');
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
      program={bstProgram}
      activeLine={exec.event?.line ?? null}
      study={STUDY_BST}
    />
  );
}
