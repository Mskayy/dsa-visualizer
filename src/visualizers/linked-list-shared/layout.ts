import type { LLState } from '../../types/structures';
import { chainIds } from '../../algorithms/linked-list/singly';

export interface NodeBoxPos {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  value: number;
  isFloat: boolean;
  isGhost: boolean;
}

export interface LLComputedLayout {
  positions: Record<string, NodeBoxPos>;
  order: string[];
  width: number;
  height: number;
  nodeW: number;
  nodeH: number;
  baseY: number;
}

const GAP = 56;
const MARGIN_X = 76;
const BASE_Y = 148;
const FLOAT_OFFSET = 86;
const NODE_H = 44;

export function computeLinkedListLayout(state: LLState, doubly: boolean): LLComputedLayout {
  const nodeW = doubly ? 124 : 96;
  const stepX = nodeW + GAP;
  const order = chainIds(state);
  const positions: Record<string, NodeBoxPos> = {};
  const chainSet = new Set(order);
  const ghostSet = new Set(state.ghosts);

  let minSlot = 0;
  let maxSlot = Math.max(order.length - 1, 0);

  for (const [, fl] of Object.entries(state.float)) {
    if (fl.slot < minSlot) minSlot = fl.slot;
    if (fl.slot > maxSlot) maxSlot = fl.slot;
  }

  const originShift = minSlot < 0 ? -minSlot * stepX : 0;

  order.forEach((id, i) => {
    const node = state.nodes[id];
    const fl = state.float[id];
    positions[id] = {
      id,
      x: MARGIN_X + originShift + (fl ? fl.slot * stepX : i * stepX),
      y: fl ? BASE_Y - FLOAT_OFFSET : BASE_Y,
      w: nodeW,
      h: NODE_H,
      value: node.value,
      isFloat: Boolean(fl),
      isGhost: ghostSet.has(id),
    };
  });

  // Also include floating / ghost nodes no longer reachable from head
  for (const [id, fl] of Object.entries(state.float)) {
    if (chainSet.has(id) || !state.nodes[id]) continue;
    positions[id] = {
      id,
      x: MARGIN_X + originShift + fl.slot * stepX,
      y: BASE_Y - FLOAT_OFFSET,
      w: nodeW,
      h: NODE_H,
      value: state.nodes[id].value,
      isFloat: true,
      isGhost: ghostSet.has(id),
    };
  }

  const contentSpan = (maxSlot - minSlot + 1) * stepX;
  return {
    positions,
    order,
    width: Math.max(520, MARGIN_X * 2 + contentSpan + 60),
    height: 256,
    nodeW,
    nodeH: NODE_H,
    baseY: BASE_Y,
  };
}
