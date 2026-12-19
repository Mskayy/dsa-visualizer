import { bstProgram } from '../../data/cpp/bst';
import { nextNodeId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { BSTNodeData, BSTState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export const BST_MAX_NODES = 15;
export const BST_MAX_DEPTH = 5;

function cloneNodes(nodes: Record<string, BSTNodeData>): Record<string, BSTNodeData> {
  const copy: Record<string, BSTNodeData> = {};
  for (const [id, data] of Object.entries(nodes)) {
    copy[id] = { ...data };
  }
  return copy;
}

function cleanState(s: BSTState): BSTState {
  return {
    nodes: cloneNodes(s.nodes),
    root: s.root,
    path: [],
    output: [],
  };
}

export function bstNodeCount(s: BSTState): number {
  return Object.keys(s.nodes).length;
}

export function bstDepth(s: BSTState): number {
  function height(id: string | null): number {
    if (!id || !s.nodes[id]) return 0;
    return 1 + Math.max(height(s.nodes[id].left), height(s.nodes[id].right));
  }
  return height(s.root);
}

export function createBSTState(values: readonly number[]): BSTState {
  const state: BSTState = {
    nodes: {},
    root: null,
    path: [],
    output: [],
  };

  function insertImmediate(id: string | null, val: number, depth: number): string | null {
    if (depth > BST_MAX_DEPTH) return id;
    if (id === null) {
      if (Object.keys(state.nodes).length >= BST_MAX_NODES) return null;
      const newId = nextNodeId('t');
      state.nodes[newId] = { id: newId, value: val, left: null, right: null };
      return newId;
    }
    const node = state.nodes[id];
    if (val < node.value) {
      node.left = insertImmediate(node.left, val, depth + 1);
    } else if (val > node.value) {
      node.right = insertImmediate(node.right, val, depth + 1);
    }
    return id;
  }

  for (const v of values) {
    state.root = insertImmediate(state.root, v, 1);
  }
  return state;
}

export function traceBSTInsert(current: BSTState, value: number): Trace<BSTState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<BSTState>(bstProgram, `insert(${value})`);

  tb.emit(state, 'insFn', 'info', `Ready: insert(${value}) using BST ordering.`);

  if (bstNodeCount(state) >= BST_MAX_NODES) {
    tb.emit(
      state,
      'insFn',
      'error',
      `Node limit reached: this lab shows up to ${BST_MAX_NODES} nodes so the tree stays readable.`,
    );
    return tb.build(state);
  }

  let duplicate = false;
  let depthExceeded = false;
  let createdId: string | undefined;

  function insertRec(id: string | null, depth: number): string | null {
    if (id === null) {
      if (depth > BST_MAX_DEPTH) {
        depthExceeded = true;
        tb.emit(
          state,
          'insNull',
          'error',
          `Depth limit reached: this lab shows up to ${BST_MAX_DEPTH} levels so the tree stays readable.`,
        );
        return null;
      }
      tb.emit(state, 'insNull', 'info', `Reached an empty spot (nullptr) at level ${depth}.`);
      const newId = nextNodeId('t');
      state.nodes[newId] = { id: newId, value, left: null, right: null };
      createdId = newId;
      return newId;
    }

    const node = state.nodes[id];
    state.current = id;
    state.path.push(id);
    tb.emit(state, 'insFn', 'visit', `Visiting node ${node.value} at level ${depth}.`, undefined, [id]);

    if (value < node.value) {
      tb.emit(
        state,
        'insLess',
        'compare',
        `${value} < ${node.value}, so move to the left subtree.`,
        undefined,
        [id],
      );
      tb.emit(state, 'insLeft', 'info', `Recursing into ${node.value}'s left child.`);
      node.left = insertRec(node.left, depth + 1);
      if (createdId && node.left === createdId) {
        state.current = createdId;
        state.found = createdId;
        tb.emit(
          state,
          'insNew',
          'success',
          `Inserted ${value} as the left child of ${node.value}.`,
          undefined,
          [createdId],
        );
      }
    } else if (value > node.value) {
      tb.emit(
        state,
        'insGreater',
        'compare',
        `${value} > ${node.value}, so move to the right subtree.`,
        undefined,
        [id],
      );
      tb.emit(state, 'insRight', 'info', `Recursing into ${node.value}'s right child.`);
      node.right = insertRec(node.right, depth + 1);
      if (createdId && node.right === createdId) {
        state.current = createdId;
        state.found = createdId;
        tb.emit(
          state,
          'insNew',
          'success',
          `Inserted ${value} as the right child of ${node.value}.`,
          undefined,
          [createdId],
        );
      }
    } else {
      duplicate = true;
      tb.emit(
        state,
        'insReturn',
        'info',
        `${value} is already in the tree. This BST ignores duplicates.`,
        undefined,
        [id],
      );
    }

    return id;
  }

  const wasEmpty = state.root === null;
  state.root = insertRec(state.root, 1);

  if (wasEmpty && createdId) {
    state.current = createdId;
    state.found = createdId;
    tb.emit(state, 'insNew', 'success', `Inserted ${value} as the root node.`, undefined, [createdId]);
  }

  const finalState = cleanState(state);
  if (!duplicate && !depthExceeded && createdId) {
    tb.emit(
      { ...finalState, found: createdId },
      'insReturn',
      'done',
      `insert(${value}) complete.`,
      undefined,
      [createdId],
    );
  }
  return tb.build(finalState);
}

export function traceBSTSearch(current: BSTState, value: number): Trace<BSTState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<BSTState>(bstProgram, `search(${value})`);
  tb.emit(state, 'srFn', 'info', `Ready: searching BST for ${value}.`);

  let foundId: string | undefined;

  function searchRec(id: string | null) {
    if (id === null) {
      tb.emit(state, 'srBase', 'notFound', `Reached nullptr. ${value} is not in the tree.`);
      tb.emit(state, 'srReturn', 'notFound', 'Returning nullptr.');
      return;
    }

    const node = state.nodes[id];
    state.current = id;
    state.path.push(id);

    if (node.value === value) {
      foundId = id;
      state.found = id;
      tb.emit(state, 'srBase', 'found', `Match! Node ${node.value} equals ${value}.`, undefined, [id]);
      tb.emit(state, 'srReturn', 'found', `Found ${value} and returning pointer to this node.`, undefined, [id]);
      return;
    }

    tb.emit(state, 'srBase', 'compare', `Node ${node.value} is not ${value}.`, undefined, [id]);
    if (value < node.value) {
      tb.emit(state, 'srLess', 'compare', `${value} < ${node.value}, searching left subtree.`, undefined, [id]);
      tb.emit(state, 'srLeft', 'info', `Recursing left from ${node.value}.`);
      searchRec(node.left);
    } else {
      tb.emit(state, 'srRight', 'info', `${value} > ${node.value}, recursing right from ${node.value}.`);
      searchRec(node.right);
    }
  }

  searchRec(state.root);
  const finalState = cleanState(state);
  if (foundId) {
    finalState.found = foundId;
  }
  return tb.build(finalState);
}

export function traceBSTDelete(current: BSTState, value: number): Trace<BSTState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<BSTState>(bstProgram, `deleteNode(${value})`);
  tb.emit(state, 'delFn', 'info', `Ready: deleteNode(${value}).`);

  let deleted = false;

  function findMinId(id: string): string {
    let curr = id;
    state.successor = curr;
    tb.emit(state, 'minFn', 'info', `Finding smallest node in right subtree starting at ${state.nodes[curr].value}.`);
    while (state.nodes[curr].left !== null) {
      tb.emit(state, 'minLoop', 'info', `${state.nodes[curr].value} has a left child, keep going left.`);
      curr = state.nodes[curr].left as string;
      state.successor = curr;
      tb.emit(state, 'minAdvance', 'visit', `Moved to ${state.nodes[curr].value}.`, undefined, [curr]);
    }
    tb.emit(state, 'minReturn', 'found', `Inorder successor is ${state.nodes[curr].value}.`, undefined, [curr]);
    return curr;
  }

  function deleteRec(id: string | null, target: number): string | null {
    if (id === null) {
      tb.emit(state, 'delNull', 'notFound', `Reached nullptr. ${target} was not found.`);
      return null;
    }

    const node = state.nodes[id];
    state.current = id;
    state.path.push(id);
    tb.emit(state, 'delFn', 'visit', `Inspecting node ${node.value} while looking for ${target}.`, undefined, [id]);

    if (target < node.value) {
      tb.emit(state, 'delLess', 'compare', `${target} < ${node.value}, go left.`);
      tb.emit(state, 'delLeft', 'info', `Recursing into left child of ${node.value}.`);
      node.left = deleteRec(node.left, target);
      return id;
    }

    if (target > node.value) {
      tb.emit(state, 'delGreater', 'compare', `${target} > ${node.value}, go right.`);
      tb.emit(state, 'delRight', 'info', `Recursing into right child of ${node.value}.`);
      node.right = deleteRec(node.right, target);
      return id;
    }

    // Found target node
    deleted = true;
    state.removing = id;

    if (node.left === null) {
      const isLeaf = node.right === null;
      tb.emit(
        state,
        'delNoLeft',
        'write',
        isLeaf
          ? `Node ${node.value} has no children (leaf), so it is simply removed.`
          : `Node ${node.value} has no left child; replacing it with its right child.`,
        undefined,
        [id],
      );
      const temp = node.right;
      tb.emit(state, 'delTakeRight', 'info', temp ? `Saved right child (${state.nodes[temp].value}).` : 'temp = nullptr.');
      delete state.nodes[id];
      state.removing = undefined;
      state.current = temp ?? undefined;
      tb.emit(state, 'delReturnRight', 'success', `Removed ${target} and returned ${temp ? state.nodes[temp].value : 'nullptr'}.`);
      return temp;
    }

    if (node.right === null) {
      tb.emit(
        state,
        'delNoRight',
        'write',
        `Node ${node.value} has no right child; replacing it with its left child.`,
        undefined,
        [id],
      );
      const temp = node.left;
      tb.emit(state, 'delTakeLeft', 'info', `Saved left child (${state.nodes[temp].value}).`);
      delete state.nodes[id];
      state.removing = undefined;
      state.current = temp;
      tb.emit(state, 'delReturnLeft', 'success', `Removed ${target} and returned ${state.nodes[temp].value}.`);
      return temp;
    }

    // Two children case: find inorder successor, copy its value, delete successor.
    const succId = findMinId(node.right);
    const succVal = state.nodes[succId].value;
    tb.emit(
      state,
      'delSuccessor',
      'info',
      `Node ${node.value} has two children. Using inorder successor ${succVal}.`,
      undefined,
      [id, succId],
    );

    node.value = succVal;
    state.removing = undefined;
    state.found = id;
    tb.emit(
      state,
      'delCopy',
      'write',
      `Copied successor value ${succVal} into node ${target}.`,
      undefined,
      [id],
    );

    state.successor = undefined;
    state.found = undefined;
    tb.emit(
      state,
      'delRecurse',
      'info',
      `Now deleting duplicate successor ${succVal} from the right subtree.`,
    );
    node.right = deleteRec(node.right, succVal);
    return id;
  }

  state.root = deleteRec(state.root, value);
  const finalState = cleanState(state);
  if (deleted) {
    tb.emit(finalState, 'delReturn', 'done', `deleteNode(${value}) complete.`);
  }
  return tb.build(finalState);
}

export function traceBSTTraversal(
  current: BSTState,
  order: 'inorder' | 'preorder' | 'postorder',
): Trace<BSTState> {
  const state = cleanState(current);
  const title = `${order}(root)`;
  const tb = new TraceBuilder<BSTState>(bstProgram, title);

  const startMark = order === 'inorder' ? 'inFn' : order === 'preorder' ? 'preFn' : 'postFn';
  tb.emit(state, startMark, 'info', `Ready: ${order} traversal.`);

  if (state.root === null) {
    const nullMark = order === 'inorder' ? 'inNull' : order === 'preorder' ? 'preNull' : 'postNull';
    tb.emit(state, nullMark, 'done', 'Tree is empty. Output is empty.');
    return tb.build(state);
  }

  function visitNode(id: string, mark: string) {
    const v = state.nodes[id].value;
    state.current = id;
    state.output.push(v);
    state.path.push(id);
    tb.emit(state, mark, 'visit', `Visited ${v}.`, undefined, [id]);
  }

  function inorder(id: string) {
    const node = state.nodes[id];
    state.current = id;
    tb.emit(
      state,
      'inLeft',
      'info',
      node.left ? `Going left from ${node.value}.` : `${node.value}'s left child is NULL.`,
      undefined,
      [id],
    );
    if (node.left) inorder(node.left);

    visitNode(id, 'inVisit');

    tb.emit(
      state,
      'inRight',
      'info',
      node.right ? `Going right from ${node.value}.` : `${node.value}'s right child is NULL.`,
      undefined,
      [id],
    );
    if (node.right) inorder(node.right);
  }

  function preorder(id: string) {
    const node = state.nodes[id];
    visitNode(id, 'preVisit');
    tb.emit(
      state,
      'preLeft',
      'info',
      node.left ? `Going left from ${node.value}.` : `${node.value}'s left child is NULL.`,
      undefined,
      [id],
    );
    if (node.left) preorder(node.left);
    tb.emit(
      state,
      'preRight',
      'info',
      node.right ? `Going right from ${node.value}.` : `${node.value}'s right child is NULL.`,
      undefined,
      [id],
    );
    if (node.right) preorder(node.right);
  }

  function postorder(id: string) {
    const node = state.nodes[id];
    state.current = id;
    tb.emit(
      state,
      'postLeft',
      'info',
      node.left ? `Going left from ${node.value}.` : `${node.value}'s left child is NULL.`,
      undefined,
      [id],
    );
    if (node.left) postorder(node.left);
    tb.emit(
      state,
      'postRight',
      'info',
      node.right ? `Going right from ${node.value}.` : `${node.value}'s right child is NULL.`,
      undefined,
      [id],
    );
    if (node.right) postorder(node.right);
    visitNode(id, 'postVisit');
  }

  if (order === 'inorder') inorder(state.root);
  else if (order === 'preorder') preorder(state.root);
  else postorder(state.root);

  const finalState: BSTState = {
    ...cleanState(state),
    output: state.output.slice(),
  };
  tb.emit(
    finalState,
    startMark,
    'done',
    `${order[0].toUpperCase()}${order.slice(1)} complete: ${finalState.output.join(' ')}`,
  );
  return tb.build(finalState);
}
