import { useCallback, useEffect, useMemo, useState } from 'react';
import { Shuffle, Trash2 } from 'lucide-react';
import {
  addGraphEdge,
  addGraphNode,
  createDefaultGraph,
  createRandomGraph,
  GRAPH_MAX_NODES,
  listUniqueEdges,
  removeGraphEdge,
  removeGraphNode,
  traceBFS,
  traceDFS,
} from '../../algorithms/graphs/graph';
import { Button } from '../../components/controls/Button';
import { ControlGroup } from '../../components/controls/ControlGroup';
import { SelectField } from '../../components/controls/Field';
import { Segmented } from '../../components/controls/Segmented';
import { Transport } from '../../components/controls/Transport';
import type { LegendItem } from '../../components/explanation/Legend';
import { useWorkspace } from '../../components/layout/WorkspaceContext';
import { VisualizerShell } from '../../components/visualizer/VisualizerShell';
import { graphProgram } from '../../data/cpp/graph';
import { STUDY_GRAPH } from '../../data/study';
import { useExecution } from '../../hooks/useExecution';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSettings } from '../../lib/settings';
import type { GraphData, GraphTraceState } from '../../types/structures';
import type { VisualizerProps } from '../registry';
import { GraphCanvas } from './GraphCanvas';
import type { GraphEditMode } from './GraphCanvas';
import styles from './GraphVisualizer.module.css';

type GraphAlgo = 'bfs' | 'dfs';

const ALGO_OPTIONS: ReadonlyArray<{ value: GraphAlgo; label: string }> = [
  { value: 'bfs', label: 'BFS' },
  { value: 'dfs', label: 'DFS' },
];

const MODE_OPTIONS: ReadonlyArray<{ value: GraphEditMode; label: string }> = [
  { value: 'move', label: 'Move' },
  { value: 'addNode', label: 'Add node' },
  { value: 'addEdge', label: 'Add edge' },
  { value: 'remove', label: 'Remove' },
];

const LEGEND: ReadonlyArray<LegendItem> = [
  { tone: 'accent', label: 'Current / active edge' },
  { tone: 'accent2', label: 'Frontier / checking' },
  { tone: 'done', label: 'Visited' },
  { tone: 'muted', label: 'Unvisited' },
];

export default function GraphVisualizer(_props: VisualizerProps) {
  const { settings, setSpeed } = useSettings();
  const { setSubtitle, registerReset } = useWorkspace();

  const [initialGraph] = useState<GraphData>(() => createDefaultGraph());
  const [graph, setGraph] = useState<GraphData>(() => initialGraph);
  const [algo, setAlgo] = useState<GraphAlgo>('bfs');
  const [editMode, setEditMode] = useState<GraphEditMode>('move');
  const [startNode, setStartNode] = useState(0);
  const [edgeU, setEdgeU] = useState(0);
  const [edgeV, setEdgeV] = useState(1);
  const [removeNodeId, setRemoveNodeId] = useState(0);
  const [removeEdgeKey, setRemoveEdgeKey] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const exec = useExecution<GraphTraceState>(settings.speed);
  const edges = useMemo(() => listUniqueEdges(graph), [graph]);

  useEffect(() => {
    setSubtitle(algo === 'bfs' ? 'Breadth-first search' : 'Depth-first search');
  }, [algo, setSubtitle]);

  // Keep selected node IDs valid when nodes are removed
  useEffect(() => {
    if (graph.nodes.length === 0) return;
    const ids = new Set(graph.nodes.map((n) => n.id));
    if (!ids.has(startNode)) setStartNode(graph.nodes[0].id);
    if (!ids.has(edgeU)) setEdgeU(graph.nodes[0].id);
    if (!ids.has(edgeV)) setEdgeV(graph.nodes[Math.min(1, graph.nodes.length - 1)].id);
    if (!ids.has(removeNodeId)) setRemoveNodeId(graph.nodes[0].id);
  }, [graph.nodes, startNode, edgeU, edgeV, removeNodeId]);

  useEffect(() => {
    if (edges.length === 0) {
      setRemoveEdgeKey('');
    } else if (!edges.some(([u, v]) => `${u}-${v}` === removeEdgeKey)) {
      setRemoveEdgeKey(`${edges[0][0]}-${edges[0][1]}`);
    }
  }, [edges, removeEdgeKey]);

  const handleResetAll = useCallback(() => {
    setGraph(initialGraph);
    setEditError(null);
    exec.clear();
    setSubtitle(algo === 'bfs' ? 'Breadth-first search' : 'Depth-first search');
  }, [initialGraph, exec, algo, setSubtitle]);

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

  const applyGraphChange = (next: GraphData) => {
    setGraph(next);
    exec.clear();
    setEditError(null);
  };

  const handleMoveNode = (id: number, x: number, y: number) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)),
    }));
  };

  const handleAddNodeAt = (x: number, y: number) => {
    const res = addGraphNode(graph, x, y);
    if (!res.ok) {
      setEditError(res.error);
      return;
    }
    applyGraphChange(res.graph);
  };

  const handleAddEdgePair = (u: number, v: number) => {
    const res = addGraphEdge(graph, u, v);
    if (!res.ok) {
      setEditError(res.error);
      return;
    }
    applyGraphChange(res.graph);
  };

  const handleRemoveNodeById = (id: number) => {
    applyGraphChange(removeGraphNode(graph, id));
  };

  const handleRemoveEdgePair = (u: number, v: number) => {
    applyGraphChange(removeGraphEdge(graph, u, v));
  };

  const handleRun = () => {
    if (graph.nodes.length === 0) {
      setEditError('Add at least one node before running traversal.');
      return;
    }
    setEditError(null);
    const trace = algo === 'bfs' ? traceBFS(graph, startNode) : traceDFS(graph, startNode);
    exec.load(trace, { autoplay: true });
    setSubtitle(`${algo}(${startNode})`);
  };

  const nodeOptions = graph.nodes.map((n) => ({ value: n.id, label: `Node ${n.id}` }));
  const edgeOptions = edges.map(([u, v]) => ({ value: `${u}-${v}`, label: `${u} – ${v}` }));
  const traceState = exec.event?.state ?? null;

  const status = exec.event
    ? { kind: exec.event.kind, description: exec.event.description }
    : {
        kind: 'info' as const,
        description:
          'Drag nodes, add nodes or edges, pick a starting node, and run BFS or DFS.',
      };

  const metrics = [
    { label: 'Nodes', value: `${graph.nodes.length} / ${GRAPH_MAX_NODES}` },
    { label: 'Edges', value: edges.length },
    { label: 'Visited', value: traceState?.visited.length ?? 0 },
  ];

  const modeHint =
    editMode === 'move'
      ? 'Drag any node to reposition it.'
      : editMode === 'addNode'
        ? 'Click empty space inside the canvas to add a node.'
        : editMode === 'addEdge'
          ? 'Click two nodes to connect them (Esc to cancel).'
          : 'Click any node or edge to remove it.';

  return (
    <VisualizerShell
      toolbar={
        <div className={styles.toolbar}>
          <Segmented
            label="Graph traversal algorithm"
            value={algo}
            options={ALGO_OPTIONS}
            onChange={(next) => {
              setAlgo(next);
              exec.clear();
            }}
          />
          <Segmented
            label="Canvas edit mode"
            value={editMode}
            options={MODE_OPTIONS}
            onChange={setEditMode}
            compact
          />
        </div>
      }
      stage={
        <GraphCanvas
          graph={graph}
          traceState={traceState}
          mode={editMode}
          onMoveNode={handleMoveNode}
          onAddNode={handleAddNodeAt}
          onAddEdge={handleAddEdgePair}
          onRemoveNode={handleRemoveNodeById}
          onRemoveEdge={handleRemoveEdgePair}
        />
      }
      extraBelowStage={
        <>
          <p className={styles.modeHint}>{modeHint}</p>
          {editError ? (
            <p className={styles.errorMsg} role="alert">
              {editError}
            </p>
          ) : null}
          <div className={styles.infoGrid}>
            <div className={styles.infoBlock}>
              <span className={styles.infoLabel}>Traversal order</span>
              <span className={styles.infoValue}>
                {traceState && traceState.order.length > 0
                  ? traceState.order.join(' → ')
                  : '—'}
              </span>
            </div>

            <div className={styles.infoBlock}>
              <span className={styles.infoLabel}>
                {algo === 'bfs' ? 'Queue (frontier)' : 'Recursion call stack'}
              </span>
              <span className={styles.infoValue}>
                {algo === 'bfs'
                  ? traceState && traceState.frontier.length > 0
                    ? `[${traceState.frontier.join(', ')}]`
                    : 'empty'
                  : traceState && traceState.callStack.length > 0
                    ? traceState.callStack.join(' › ')
                    : 'empty'}
              </span>
            </div>

            <div className={styles.infoBlock}>
              <span className={styles.infoLabel}>Adjacency list</span>
              <div className={styles.adjList}>
                {graph.nodes.length === 0 ? (
                  <span>empty</span>
                ) : (
                  graph.nodes.map((n) => (
                    <span key={n.id}>
                      {n.id}: {(graph.adj[n.id] ?? []).join(', ') || '∅'}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      }
      legend={LEGEND}
      status={status}
      metrics={metrics}
      controls={
        <>
          <ControlGroup title="Run traversal" row>
            <SelectField
              label="Start node"
              value={startNode}
              options={nodeOptions.length > 0 ? nodeOptions : [{ value: 0, label: 'None' }]}
              disabled={nodeOptions.length === 0}
              className={styles.selField}
              onChange={(e) => setStartNode(Number(e.target.value))}
            />
            <Button variant="primary" compact onClick={handleRun} disabled={nodeOptions.length === 0}>
              Run {algo.toUpperCase()}
            </Button>
            <Button
              compact
              onClick={() => {
                const next = createRandomGraph();
                applyGraphChange(next);
                setStartNode(next.nodes[0]?.id ?? 0);
              }}
            >
              <Shuffle size={14} aria-hidden="true" />
              <span>Random graph</span>
            </Button>
            <Button
              compact
              variant="ghost"
              onClick={() => applyGraphChange({ nodes: [], adj: {} })}
              disabled={graph.nodes.length === 0}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Clear</span>
            </Button>
          </ControlGroup>

          <ControlGroup title="Edit graph">
            <div className={styles.row}>
              <Button
                compact
                onClick={() => {
                  const angle = Math.random() * Math.PI * 2;
                  handleAddNodeAt(400 + Math.cos(angle) * 180, 240 + Math.sin(angle) * 120);
                }}
              >
                Add node
              </Button>
              <SelectField
                label="From"
                value={edgeU}
                options={nodeOptions.length > 0 ? nodeOptions : [{ value: 0, label: '—' }]}
                disabled={nodeOptions.length === 0}
                className={styles.selField}
                onChange={(e) => setEdgeU(Number(e.target.value))}
              />
              <SelectField
                label="To"
                value={edgeV}
                options={nodeOptions.length > 0 ? nodeOptions : [{ value: 0, label: '—' }]}
                disabled={nodeOptions.length === 0}
                className={styles.selField}
                onChange={(e) => setEdgeV(Number(e.target.value))}
              />
              <Button
                compact
                disabled={nodeOptions.length < 2}
                onClick={() => handleAddEdgePair(edgeU, edgeV)}
              >
                Add edge
              </Button>
            </div>

            <div className={styles.row}>
              <SelectField
                label="Remove node"
                value={removeNodeId}
                options={nodeOptions.length > 0 ? nodeOptions : [{ value: 0, label: '—' }]}
                disabled={nodeOptions.length === 0}
                className={styles.selField}
                onChange={(e) => setRemoveNodeId(Number(e.target.value))}
              />
              <Button
                compact
                disabled={nodeOptions.length === 0}
                onClick={() => handleRemoveNodeById(removeNodeId)}
              >
                Delete node
              </Button>
              <SelectField
                label="Remove edge"
                value={removeEdgeKey}
                options={edgeOptions.length > 0 ? edgeOptions : [{ value: '', label: '—' }]}
                disabled={edgeOptions.length === 0}
                className={styles.selField}
                onChange={(e) => setRemoveEdgeKey(e.target.value)}
              />
              <Button
                compact
                disabled={edgeOptions.length === 0}
                onClick={() => {
                  const [u, v] = removeEdgeKey.split('-').map(Number);
                  if (!Number.isNaN(u) && !Number.isNaN(v)) {
                    handleRemoveEdgePair(u, v);
                  }
                }}
              >
                Delete edge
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
      program={graphProgram}
      activeLine={exec.event?.line ?? null}
      study={STUDY_GRAPH}
    />
  );
}
