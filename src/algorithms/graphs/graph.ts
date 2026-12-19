import { graphProgram } from '../../data/cpp/graph';
import { randomInt } from '../../lib/random';
import type { Trace } from '../../types/execution';
import type { GraphData, GraphTraceState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export const GRAPH_MAX_NODES = 10;

export function createDefaultGraph(): GraphData {
  const nodes = [
    { id: 0, x: 400, y: 80 },
    { id: 1, x: 220, y: 190 },
    { id: 2, x: 580, y: 190 },
    { id: 3, x: 150, y: 360 },
    { id: 4, x: 340, y: 350 },
    { id: 5, x: 580, y: 360 },
  ];
  const adj: Record<number, number[]> = {
    0: [1, 2],
    1: [0, 3, 4],
    2: [0, 5],
    3: [1],
    4: [1, 5],
    5: [2, 4],
  };
  return { nodes, adj };
}

export function createRandomGraph(): GraphData {
  const count = randomInt(5, 8);
  const cx = 400;
  const cy = 240;
  const rx = 250;
  const ry = 165;
  const nodes = Array.from({ length: count }, (_, id) => {
    const angle = (Math.PI * 2 * id) / count - Math.PI / 2;
    const jx = randomInt(-26, 26);
    const jy = randomInt(-22, 22);
    return {
      id,
      x: Math.round(cx + Math.cos(angle) * rx + jx),
      y: Math.round(cy + Math.sin(angle) * ry + jy),
    };
  });

  const adj: Record<number, number[]> = {};
  for (let i = 0; i < count; i++) adj[i] = [];

  const connect = (u: number, v: number) => {
    if (u === v || adj[u].includes(v)) return;
    adj[u].push(v);
    adj[v].push(u);
  };

  // Spanning tree so the graph starts connected.
  for (let i = 1; i < count; i++) {
    const parent = randomInt(0, i - 1);
    connect(parent, i);
  }

  // Add 1 to 3 extra edges.
  const extras = randomInt(1, 3);
  let tries = 0;
  let added = 0;
  while (added < extras && tries < 30) {
    tries++;
    const u = randomInt(0, count - 1);
    const v = randomInt(0, count - 1);
    if (u !== v && !adj[u].includes(v)) {
      connect(u, v);
      added++;
    }
  }

  return { nodes, adj };
}

export function nextGraphNodeId(graph: GraphData): number {
  const used = new Set(graph.nodes.map((n) => n.id));
  for (let id = 0; id < 100; id++) {
    if (!used.has(id)) return id;
  }
  return graph.nodes.length;
}

export function addGraphNode(
  graph: GraphData,
  x: number,
  y: number,
): { ok: true; graph: GraphData; id: number } | { ok: false; error: string } {
  if (graph.nodes.length >= GRAPH_MAX_NODES) {
    return { ok: false, error: `This lab supports up to ${GRAPH_MAX_NODES} nodes.` };
  }
  const id = nextGraphNodeId(graph);
  const nextAdj: Record<number, number[]> = {};
  for (const [k, v] of Object.entries(graph.adj)) {
    nextAdj[Number(k)] = v.slice();
  }
  nextAdj[id] = [];
  return {
    ok: true,
    id,
    graph: {
      nodes: [...graph.nodes, { id, x: Math.round(x), y: Math.round(y) }],
      adj: nextAdj,
    },
  };
}

export function addGraphEdge(
  graph: GraphData,
  u: number,
  v: number,
): { ok: true; graph: GraphData } | { ok: false; error: string } {
  if (u === v) {
    return { ok: false, error: 'Self-loops are not allowed in this graph.' };
  }
  if (!graph.adj[u] || !graph.adj[v]) {
    return { ok: false, error: 'Select two existing nodes.' };
  }
  if (graph.adj[u].includes(v)) {
    return { ok: false, error: `Edge (${u}, ${v}) already exists.` };
  }
  const nextAdj: Record<number, number[]> = {};
  for (const [k, list] of Object.entries(graph.adj)) {
    nextAdj[Number(k)] = list.slice();
  }
  nextAdj[u].push(v);
  nextAdj[v].push(u);
  return {
    ok: true,
    graph: { nodes: graph.nodes.slice(), adj: nextAdj },
  };
}

export function removeGraphNode(graph: GraphData, id: number): GraphData {
  const nextAdj: Record<number, number[]> = {};
  for (const [k, list] of Object.entries(graph.adj)) {
    const key = Number(k);
    if (key === id) continue;
    nextAdj[key] = list.filter((n) => n !== id);
  }
  return {
    nodes: graph.nodes.filter((n) => n.id !== id),
    adj: nextAdj,
  };
}

export function removeGraphEdge(graph: GraphData, u: number, v: number): GraphData {
  const nextAdj: Record<number, number[]> = {};
  for (const [k, list] of Object.entries(graph.adj)) {
    const key = Number(k);
    if (key === u) nextAdj[key] = list.filter((n) => n !== v);
    else if (key === v) nextAdj[key] = list.filter((n) => n !== u);
    else nextAdj[key] = list.slice();
  }
  return {
    nodes: graph.nodes.slice(),
    adj: nextAdj,
  };
}

export function listUniqueEdges(graph: GraphData): Array<[number, number]> {
  const edges: Array<[number, number]> = [];
  const seen = new Set<string>();
  for (const node of graph.nodes) {
    for (const nb of graph.adj[node.id] ?? []) {
      const a = Math.min(node.id, nb);
      const b = Math.max(node.id, nb);
      const key = `${a}-${b}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([a, b]);
      }
    }
  }
  return edges;
}

export function traceBFS(graph: GraphData, start: number): Trace<GraphTraceState> {
  const visited = new Set<number>();
  const q: number[] = [];
  const order: number[] = [];

  const snap = (overrides?: Partial<GraphTraceState>): GraphTraceState => ({
    visited: Array.from(visited),
    frontier: q.slice(),
    callStack: [],
    order: order.slice(),
    mode: 'bfs',
    ...overrides,
  });

  const tb = new TraceBuilder<GraphTraceState>(graphProgram, `bfs(${start})`);
  tb.emit(snap(), 'bfsFn', 'info', `Ready: Breadth-First Search starting at node ${start}.`);

  if (!graph.adj[start]) {
    tb.emit(snap(), 'bfsDone', 'error', `Node ${start} is not in the graph.`);
    return tb.build(snap());
  }

  tb.emit(snap(), 'bfsInit', 'info', 'Initialized empty visited map and queue q.');

  visited.add(start);
  tb.emit(snap({ current: start }), 'bfsMarkStart', 'visit', `Marked start node ${start} as visited.`, undefined, [start]);

  q.push(start);
  tb.emit(snap({ current: start }), 'bfsPushStart', 'info', `Pushed ${start} into queue q.`, undefined, [start]);

  while (q.length > 0) {
    tb.emit(snap(), 'bfsLoop', 'info', `Queue has ${q.length} node(s): [${q.join(', ')}].`);

    const node = q.shift() as number;
    tb.emit(snap({ current: node }), 'bfsFront', 'info', `Popped front node ${node} from queue q.`, undefined, [node]);

    order.push(node);
    tb.emit(snap({ current: node }), 'bfsVisit', 'visit', `Visited node ${node}.`, undefined, [node]);

    const neighbors = graph.adj[node] ?? [];
    tb.emit(
      snap({ current: node }),
      'bfsNeighbors',
      'info',
      neighbors.length > 0
        ? `Checking neighbors of ${node}: [${neighbors.join(', ')}].`
        : `Node ${node} has no neighbors.`,
      undefined,
      [node],
    );

    for (const neighbor of neighbors) {
      const already = visited.has(neighbor);
      tb.emit(
        snap({ current: node, checking: neighbor, activeEdge: [node, neighbor] }),
        'bfsCheck',
        'compare',
        already
          ? `Neighbor ${neighbor} is already visited. Skipping.`
          : `Neighbor ${neighbor} is unvisited.`,
        undefined,
        [node, neighbor],
      );

      if (!already) {
        visited.add(neighbor);
        tb.emit(
          snap({ current: node, checking: neighbor, activeEdge: [node, neighbor] }),
          'bfsMark',
          'write',
          `Marked ${neighbor} as visited.`,
          undefined,
          [neighbor],
        );

        q.push(neighbor);
        tb.emit(
          snap({ current: node, checking: neighbor, activeEdge: [node, neighbor] }),
          'bfsPush',
          'info',
          `Pushed ${neighbor} onto queue q.`,
          undefined,
          [neighbor],
        );
      }
    }
  }

  const unreachable = graph.nodes.map((n) => n.id).filter((id) => !visited.has(id));
  const doneMsg =
    unreachable.length > 0
      ? `BFS complete: [${order.join(', ')}]. Unreachable from ${start}: [${unreachable.join(', ')}].`
      : `BFS complete: [${order.join(', ')}].`;

  const finalState = snap();
  tb.emit(finalState, 'bfsDone', 'done', doneMsg);
  return tb.build(finalState);
}

export function traceDFS(graph: GraphData, start: number): Trace<GraphTraceState> {
  const visited = new Set<number>();
  const callStack: number[] = [];
  const order: number[] = [];

  const snap = (overrides?: Partial<GraphTraceState>): GraphTraceState => ({
    visited: Array.from(visited),
    frontier: [],
    callStack: callStack.slice(),
    order: order.slice(),
    mode: 'dfs',
    ...overrides,
  });

  const tb = new TraceBuilder<GraphTraceState>(graphProgram, `dfs(${start})`);
  tb.emit(snap(), 'dfsFn', 'info', `Ready: Depth-First Search starting at node ${start}.`);

  if (!graph.adj[start]) {
    tb.emit(snap(), 'dfsReturn', 'error', `Node ${start} is not in the graph.`);
    return tb.build(snap());
  }

  function dfs(node: number) {
    callStack.push(node);
    visited.add(node);
    tb.emit(snap({ current: node }), 'dfsMark', 'info', `Entered dfs(${node}) and marked ${node} visited.`, undefined, [node]);

    order.push(node);
    tb.emit(snap({ current: node }), 'dfsVisit', 'visit', `Visited node ${node}.`, undefined, [node]);

    const neighbors = graph.adj[node] ?? [];
    tb.emit(
      snap({ current: node }),
      'dfsNeighbors',
      'info',
      neighbors.length > 0
        ? `Checking neighbors of ${node}: [${neighbors.join(', ')}].`
        : `Node ${node} has no neighbors.`,
      undefined,
      [node],
    );

    for (const neighbor of neighbors) {
      const already = visited.has(neighbor);
      tb.emit(
        snap({ current: node, checking: neighbor, activeEdge: [node, neighbor] }),
        'dfsCheck',
        'compare',
        already
          ? `Neighbor ${neighbor} is already visited. Skipping.`
          : `Neighbor ${neighbor} is unvisited. Recursing deeper.`,
        undefined,
        [node, neighbor],
      );

      if (!already) {
        tb.emit(
          snap({ current: node, checking: neighbor, activeEdge: [node, neighbor] }),
          'dfsCall',
          'info',
          `Calling dfs(${neighbor}).`,
          undefined,
          [neighbor],
        );
        dfs(neighbor);
      }
    }

    callStack.pop();
    tb.emit(snap({ current: callStack[callStack.length - 1] }), 'dfsReturn', 'info', `Finished dfs(${node}), backtracking.`);
  }

  dfs(start);

  const unreachable = graph.nodes.map((n) => n.id).filter((id) => !visited.has(id));
  const doneMsg =
    unreachable.length > 0
      ? `DFS complete: [${order.join(', ')}]. Unreachable from ${start}: [${unreachable.join(', ')}].`
      : `DFS complete: [${order.join(', ')}].`;

  const finalState = snap();
  tb.emit(finalState, 'dfsReturn', 'done', doneMsg);
  return tb.build(finalState);
}
