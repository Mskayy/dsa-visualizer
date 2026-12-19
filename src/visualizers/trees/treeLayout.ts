import type { BSTState } from '../../types/structures';

export interface TreeNodePos {
  id: string;
  value: number;
  x: number;
  y: number;
  depth: number;
}

export interface TreeEdge {
  childId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface TreeLayout {
  nodes: TreeNodePos[];
  edges: TreeEdge[];
  width: number;
  height: number;
}

const X_SPACING = 64;
const Y_SPACING = 72;
const PAD_X = 48;
const PAD_Y = 44;

export function computeTreeLayout(state: BSTState): TreeLayout {
  const nodes: TreeNodePos[] = [];
  const edges: TreeEdge[] = [];
  const posById = new Map<string, TreeNodePos>();
  let order = 0;
  let maxDepth = 0;

  function assign(id: string | null, depth: number) {
    if (!id || !state.nodes[id]) return;
    const data = state.nodes[id];
    assign(data.left, depth + 1);
    const x = PAD_X + order * X_SPACING;
    const y = PAD_Y + depth * Y_SPACING;
    order += 1;
    if (depth > maxDepth) maxDepth = depth;
    const pos: TreeNodePos = { id, value: data.value, x, y, depth };
    nodes.push(pos);
    posById.set(id, pos);
    assign(data.right, depth + 1);
  }

  assign(state.root, 0);

  for (const pos of nodes) {
    const data = state.nodes[pos.id];
    if (data.left && posById.has(data.left)) {
      const child = posById.get(data.left) as TreeNodePos;
      edges.push({ childId: child.id, x1: pos.x, y1: pos.y, x2: child.x, y2: child.y });
    }
    if (data.right && posById.has(data.right)) {
      const child = posById.get(data.right) as TreeNodePos;
      edges.push({ childId: child.id, x1: pos.x, y1: pos.y, x2: child.x, y2: child.y });
    }
  }

  const width = Math.max(420, PAD_X * 2 + Math.max(0, order - 1) * X_SPACING);
  const height = Math.max(220, PAD_Y * 2 + maxDepth * Y_SPACING);
  return { nodes, edges, width, height };
}
