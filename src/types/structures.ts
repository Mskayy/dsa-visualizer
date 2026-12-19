export type CellRole =
  | 'default'
  | 'active'
  | 'compare'
  | 'modified'
  | 'found'
  | 'dim'
  | 'empty'
  | 'used'
  | 'error';

export type BarRole =
  | 'default'
  | 'compare'
  | 'swap'
  | 'write'
  | 'sorted'
  | 'pivot'
  | 'min'
  | 'key'
  | 'left'
  | 'right'
  | 'ltPivot'
  | 'dim';

export interface PointerMarker {
  label: string;
  index: number;
  side?: 'top' | 'bottom';
  tone?: 'accent' | 'accent2' | 'muted' | 'success' | 'danger';
}

export interface ArrayState {
  values: number[];
  ids: number[];
  capacity: number;
  roles: Record<number, CellRole>;
  pointer?: { label: string; index: number };
  output: number[];
  foundIndex?: number;
}

export interface SearchState {
  values: number[];
  ids: number[];
  target: number;
  checking?: number;
  low?: number;
  high?: number;
  mid?: number;
  eliminated: number[];
  found?: number;
  comparisons: number;
}

export interface MergeBuffers {
  left: number[];
  right: number[];
  i: number;
  j: number;
  takenL: number[];
  takenR: number[];
}

export interface SortState {
  values: number[];
  ids: number[];
  roles: Record<number, BarRole>;
  sorted: number[];
  range?: [number, number];
  pointers: PointerMarker[];
  hole?: number;
  floating?: { value: number; index: number; id: number };
  buffers?: MergeBuffers;
  callStack?: string[];
}

export interface StackState {
  slots: Array<number | null>;
  ids: Array<number | null>;
  max: number;
  top: number;
  roles: Record<number, CellRole>;
  output: number[];
  shake?: boolean;
  lastValue?: number;
}

export interface QueueState {
  slots: Array<number | null>;
  ids: Array<number | null>;
  max: number;
  front: number;
  rear: number;
  roles: Record<number, CellRole>;
  output: number[];
  shake?: boolean;
  lastValue?: number;
}

export interface CircularQueueState {
  slots: Array<number | null>;
  ids: Array<number | null>;
  max: number;
  front: number;
  rear: number;
  roles: Record<number, CellRole>;
  output: number[];
  shake?: boolean;
  wrapArc?: { from: number; to: number; label: string };
  lastValue?: number;
}

export interface LLNodeData {
  id: string;
  value: number;
  next: string | null;
  prev?: string | null;
}

export interface LLState {
  nodes: Record<string, LLNodeData>;
  head: string | null;
  vars: Record<string, string | null>;
  float: Record<string, { slot: number }>;
  ghosts: string[];
  activeNodes: string[];
  activeLinks: Array<{ from: string; field: 'next' | 'prev' }>;
  output: number[];
  foundId?: string;
}

export interface BSTNodeData {
  id: string;
  value: number;
  left: string | null;
  right: string | null;
}

export interface BSTState {
  nodes: Record<string, BSTNodeData>;
  root: string | null;
  current?: string;
  path: string[];
  found?: string;
  successor?: string;
  removing?: string;
  output: number[];
}

export interface GraphNodePos {
  id: number;
  x: number;
  y: number;
}

export interface GraphData {
  nodes: GraphNodePos[];
  adj: Record<number, number[]>;
}

export interface GraphTraceState {
  current?: number;
  visited: number[];
  frontier: number[];
  callStack: number[];
  activeEdge?: [number, number];
  order: number[];
  checking?: number;
  mode: 'bfs' | 'dfs';
}
