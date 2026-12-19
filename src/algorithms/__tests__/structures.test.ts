import { describe, expect, it } from 'vitest';
import {
  createArrayState,
  traceArrayAccess,
  traceArrayDelete,
  traceArrayInsert,
  traceArraySearch,
  traceArrayUpdate,
} from '../arrays/operations';
import { ARRAY_CAPACITY, arraysProgram } from '../../data/cpp/arrays';
import {
  createStackState,
  traceStackPop,
  traceStackPush,
} from '../stack/stack';
import { getStackProgram } from '../../data/cpp/stack';
import {
  createQueueState,
  traceQueueDequeue,
  traceQueueEnqueue,
} from '../queue/queue';
import {
  circularQueueSize,
  createCircularQueueState,
  traceCircularDequeue,
  traceCircularEnqueue,
} from '../queue/circularQueue';
import {
  chainIds,
  chainValues,
  createSLLState,
  traceSLLDeleteBeginning,
  traceSLLDeleteEnd,
  traceSLLDeletePosition,
  traceSLLInsertBeginning,
  traceSLLInsertEnd,
  traceSLLInsertPosition,
} from '../linked-list/singly';
import {
  createDLLState,
  traceDLLDeleteBeginning,
  traceDLLDeleteEnd,
  traceDLLDeletePosition,
  traceDLLInsertBeginning,
  traceDLLInsertEnd,
  traceDLLInsertPosition,
} from '../linked-list/doubly';
import {
  createBSTState,
  traceBSTDelete,
  traceBSTInsert,
  traceBSTTraversal,
} from '../trees/bst';
import {
  addGraphEdge,
  addGraphNode,
  createDefaultGraph,
  removeGraphNode,
  traceBFS,
  traceDFS,
} from '../graphs/graph';
import { randomInt } from '../../lib/random';

describe('arrays', () => {
  it('supports insert, update, delete, access, search and boundary errors', () => {
    let s = createArrayState([10, 20, 30]);
    s = traceArrayInsert(s, 1, 15).final;
    expect(s.values).toEqual([10, 15, 20, 30]);

    s = traceArrayUpdate(s, 2, 25).final;
    expect(s.values).toEqual([10, 15, 25, 30]);

    expect(traceArrayAccess(s, 2).events.some((e) => e.kind === 'found')).toBe(true);
    expect(traceArrayAccess(s, 9).events.some((e) => e.kind === 'error')).toBe(true);
    expect(traceArraySearch(s, 25).final.foundIndex).toBe(2);

    s = traceArrayDelete(s, 1).final;
    expect(s.values).toEqual([10, 25, 30]);

    // Fill to capacity then overflow
    let full = createArrayState(Array.from({ length: ARRAY_CAPACITY }, (_, i) => i));
    const ovf = traceArrayInsert(full, 0, 99);
    const errEv = ovf.events.find((e) => e.kind === 'error');
    expect(errEv).toBeDefined();
    expect(errEv?.line).toBe(arraysProgram.line('insertFullReturn'));

    // Empty delete error
    const empty = createArrayState([]);
    expect(traceArrayDelete(empty, 0).events.some((e) => e.kind === 'error')).toBe(true);
  });
});

describe('stack', () => {
  it('enforces LIFO, overflow, and underflow', () => {
    const prog = getStackProgram(3);
    let s = createStackState(3);
    expect(traceStackPop(s).events.some((e) => e.line === prog.line('underflow'))).toBe(true);

    s = traceStackPush(s, 10).final;
    s = traceStackPush(s, 20).final;
    s = traceStackPush(s, 30).final;
    const ovf = traceStackPush(s, 40);
    expect(ovf.events.some((e) => e.kind === 'error' && e.line === prog.line('overflow'))).toBe(true);

    const p1 = traceStackPop(s);
    expect(p1.final.lastValue).toBe(30);
    expect(p1.final.top).toBe(1);
  });
});

describe('linear queue', () => {
  it('enforces FIFO, rear==MAX-1 full condition, and reset on empty', () => {
    let q = createQueueState(3, [1, 2, 3]);
    q = traceQueueDequeue(q).final;
    expect(q.front).toBe(1);
    expect(q.rear).toBe(2);

    // Even with front == 1 (1 wasted slot), linear queue is full.
    const fullTrace = traceQueueEnqueue(q, 4);
    expect(fullTrace.events.some((e) => e.kind === 'error')).toBe(true);

    q = traceQueueDequeue(q).final;
    q = traceQueueDequeue(q).final;
    expect(q.front).toBe(-1);
    expect(q.rear).toBe(-1);
  });
});

describe('circular queue', () => {
  it('wraps around correctly and resets on last dequeue', () => {
    let cq = createCircularQueueState(4, [10, 20, 30, 40]);
    expect(traceCircularEnqueue(cq, 50).events.some((e) => e.kind === 'error')).toBe(true);

    cq = traceCircularDequeue(cq).final;
    cq = traceCircularDequeue(cq).final;
    expect(cq.front).toBe(2);
    expect(cq.rear).toBe(3);

    cq = traceCircularEnqueue(cq, 50).final;
    expect(cq.rear).toBe(0);
    cq = traceCircularEnqueue(cq, 60).final;
    expect(cq.rear).toBe(1);
    expect(circularQueueSize(cq)).toBe(4);

    // Empty all 4
    for (let i = 0; i < 4; i++) cq = traceCircularDequeue(cq).final;
    expect(cq.front).toBe(-1);
    expect(cq.rear).toBe(-1);
  });
});

describe('linked lists', () => {
  it('singly linked list matches reference array across 150 random ops', () => {
    let sll = createSLLState([10, 20]);
    let ref = [10, 20];

    for (let step = 0; step < 150; step++) {
      const op = randomInt(0, 5);
      const val = randomInt(1, 99);
      if (op === 0) {
        sll = traceSLLInsertBeginning(sll, val).final;
        ref.unshift(val);
      } else if (op === 1) {
        sll = traceSLLInsertEnd(sll, val).final;
        ref.push(val);
      } else if (op === 2) {
        const pos = randomInt(0, ref.length + 1);
        const tr = traceSLLInsertPosition(sll, pos, val);
        sll = tr.final;
        if (pos <= ref.length) ref.splice(pos, 0, val);
        else expect(tr.events.some((e) => e.kind === 'error')).toBe(true);
      } else if (op === 3) {
        sll = traceSLLDeleteBeginning(sll).final;
        if (ref.length > 0) ref.shift();
      } else if (op === 4) {
        sll = traceSLLDeleteEnd(sll).final;
        if (ref.length > 0) ref.pop();
      } else {
        const pos = randomInt(0, ref.length);
        const tr = traceSLLDeletePosition(sll, pos);
        sll = tr.final;
        if (pos < ref.length) ref.splice(pos, 1);
        else expect(tr.events.some((e) => e.kind === 'error')).toBe(true);
      }

      expect(chainValues(sll)).toEqual(ref);
      expect(Object.keys(sll.float)).toHaveLength(0);
      expect(sll.ghosts).toHaveLength(0);
      expect(Object.keys(sll.nodes)).toHaveLength(chainIds(sll).length);
    }
  });

  it('doubly linked list maintains prev/next invariants across 150 random ops', () => {
    let dll = createDLLState([10, 20, 30]);
    let ref = [10, 20, 30];

    for (let step = 0; step < 150; step++) {
      const op = randomInt(0, 5);
      const val = randomInt(1, 99);
      if (op === 0) {
        dll = traceDLLInsertBeginning(dll, val).final;
        ref.unshift(val);
      } else if (op === 1) {
        dll = traceDLLInsertEnd(dll, val).final;
        ref.push(val);
      } else if (op === 2) {
        const pos = randomInt(0, ref.length + 1);
        const tr = traceDLLInsertPosition(dll, pos, val);
        dll = tr.final;
        if (pos <= ref.length) ref.splice(pos, 0, val);
        else expect(tr.events.some((e) => e.kind === 'error')).toBe(true);
      } else if (op === 3) {
        dll = traceDLLDeleteBeginning(dll).final;
        if (ref.length > 0) ref.shift();
      } else if (op === 4) {
        dll = traceDLLDeleteEnd(dll).final;
        if (ref.length > 0) ref.pop();
      } else {
        const pos = randomInt(0, ref.length);
        const tr = traceDLLDeletePosition(dll, pos);
        dll = tr.final;
        if (pos < ref.length) ref.splice(pos, 1);
        else expect(tr.events.some((e) => e.kind === 'error')).toBe(true);
      }

      const ids = chainIds(dll);
      expect(ids.map((id) => dll.nodes[id].value)).toEqual(ref);
      if (ids.length > 0) {
        expect(dll.nodes[ids[0]].prev).toBeNull();
        for (let i = 0; i < ids.length - 1; i++) {
          expect(dll.nodes[ids[i + 1]].prev).toBe(ids[i]);
        }
      }
      expect(Object.keys(dll.float)).toHaveLength(0);
      expect(dll.ghosts).toHaveLength(0);
    }
  });
});

describe('BST', () => {
  it('handles duplicate insert, all delete cases, and ordered traversals', () => {
    let bst = createBSTState([50, 30, 70, 20, 40, 60, 80]);
    expect(traceBSTTraversal(bst, 'inorder').final.output).toEqual([20, 30, 40, 50, 60, 70, 80]);
    expect(traceBSTTraversal(bst, 'preorder').final.output).toEqual([50, 30, 20, 40, 70, 60, 80]);
    expect(traceBSTTraversal(bst, 'postorder').final.output).toEqual([20, 40, 30, 60, 80, 70, 50]);

    // Duplicate insert is a no-op
    bst = traceBSTInsert(bst, 40).final;
    expect(traceBSTTraversal(bst, 'inorder').final.output).toEqual([20, 30, 40, 50, 60, 70, 80]);

    // Delete leaf
    bst = traceBSTDelete(bst, 20).final;
    expect(traceBSTTraversal(bst, 'inorder').final.output).toEqual([30, 40, 50, 60, 70, 80]);

    // Delete one-child node (30 now has only right child 40)
    bst = traceBSTDelete(bst, 30).final;
    expect(traceBSTTraversal(bst, 'inorder').final.output).toEqual([40, 50, 60, 70, 80]);

    // Delete two-children root (50)
    bst = traceBSTDelete(bst, 50).final;
    expect(traceBSTTraversal(bst, 'inorder').final.output).toEqual([40, 60, 70, 80]);
  });
});

describe('graph', () => {
  it('produces valid BFS/DFS order and rejects self-loops/duplicates', () => {
    let g = createDefaultGraph();
    expect(addGraphEdge(g, 0, 0).ok).toBe(false);
    expect(addGraphEdge(g, 0, 1).ok).toBe(false);

    const bfs = traceBFS(g, 0).final;
    expect(bfs.order).toEqual([0, 1, 2, 3, 4, 5]);

    const dfs = traceDFS(g, 0).final;
    expect(dfs.order).toEqual([0, 1, 3, 4, 5, 2]);

    // Adding a disconnected node should remain unreachable
    const added = addGraphNode(g, 700, 100);
    expect(added.ok).toBe(true);
    if (added.ok) {
      g = added.graph;
      const bfs2 = traceBFS(g, 0).final;
      expect(bfs2.order).not.toContain(added.id);
      g = removeGraphNode(g, 1);
      for (const list of Object.values(g.adj)) {
        expect(list).not.toContain(1);
      }
    }
  });
});
