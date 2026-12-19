import { singlyLinkedListProgram } from '../../data/cpp/singlyLinkedList';
import { nextNodeId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { LLNodeData, LLState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export const SLL_MAX_NODES = 8;

export function createSLLState(values: readonly number[]): LLState {
  const nodes: Record<string, LLNodeData> = {};
  let head: string | null = null;
  let prevId: string | null = null;

  for (const v of values.slice(0, SLL_MAX_NODES)) {
    const id = nextNodeId('s');
    nodes[id] = { id, value: v, next: null };
    if (head === null) head = id;
    if (prevId !== null) nodes[prevId].next = id;
    prevId = id;
  }

  return {
    nodes,
    head,
    vars: {},
    float: {},
    ghosts: [],
    activeNodes: [],
    activeLinks: [],
    output: [],
  };
}

export function chainIds(state: LLState): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  let curr = state.head;
  while (curr !== null && !seen.has(curr) && state.nodes[curr]) {
    seen.add(curr);
    ids.push(curr);
    curr = state.nodes[curr].next;
  }
  return ids;
}

export function chainValues(state: LLState): number[] {
  return chainIds(state).map((id) => state.nodes[id].value);
}

function cloneBase(src: LLState): LLState {
  const nodes: Record<string, LLNodeData> = {};
  for (const [id, data] of Object.entries(src.nodes)) {
    nodes[id] = { ...data };
  }
  return {
    nodes,
    head: src.head,
    vars: {},
    float: {},
    ghosts: [],
    activeNodes: [],
    activeLinks: [],
    output: [],
  };
}

function pruneToChain(state: LLState): LLState {
  const keep = new Set(chainIds(state));
  const nodes: Record<string, LLNodeData> = {};
  for (const id of keep) {
    nodes[id] = { ...state.nodes[id] };
  }
  return {
    nodes,
    head: state.head,
    vars: {},
    float: {},
    ghosts: [],
    activeNodes: [],
    activeLinks: [],
    output: state.output.slice(),
    foundId: state.foundId,
  };
}

export function traceSLLInsertBeginning(current: LLState, value: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, `insertAtBeginning(${value})`);
  tb.emit(state, 'ibFn', 'info', `Ready: insertAtBeginning(${value}).`);

  const newId = nextNodeId('s');
  state.nodes[newId] = { id: newId, value, next: null };
  state.float[newId] = { slot: -0.6 };
  state.vars = { newNode: newId };
  state.activeNodes = [newId];
  tb.emit(state, 'ibNew', 'visit', `Allocated newNode with data = ${value} and next = nullptr.`);

  state.nodes[newId].next = state.head;
  state.activeLinks = [{ from: newId, field: 'next' }];
  tb.emit(
    state,
    'ibLink',
    'write',
    state.head
      ? `Set newNode->next = head (${state.nodes[state.head].value}).`
      : 'List is empty, so newNode->next = nullptr.',
  );

  state.head = newId;
  state.float = {};
  state.vars = {};
  state.activeLinks = [];
  const finalState = pruneToChain(state);
  tb.emit(
    { ...finalState, activeNodes: [newId] },
    'ibHead',
    'success',
    `Moved head to newNode (${value}). Insertion takes O(1).`,
  );
  return tb.build(finalState);
}

export function traceSLLInsertEnd(current: LLState, value: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, `insertAtEnd(${value})`);
  tb.emit(state, 'ieFn', 'info', `Ready: insertAtEnd(${value}).`);

  const len = chainIds(state).length;
  const newId = nextNodeId('s');
  state.nodes[newId] = { id: newId, value, next: null };
  state.float[newId] = { slot: len === 0 ? 0 : len + 0.1 };
  state.vars = { newNode: newId };
  state.activeNodes = [newId];
  tb.emit(state, 'ieNew', 'visit', `Allocated newNode(${value}) with next = nullptr.`);

  if (state.head === null) {
    tb.emit(state, 'ieEmpty', 'compare', 'List is empty (head == nullptr).');
    state.head = newId;
    state.float = {};
    state.vars = {};
    const finalState = pruneToChain(state);
    tb.emit(
      { ...finalState, activeNodes: [newId] },
      'ieHead',
      'success',
      `Set head = newNode (${value}).`,
    );
    return tb.build(finalState);
  }

  let temp: string = state.head;
  state.vars = { newNode: newId, temp };
  state.activeNodes = [temp, newId];
  tb.emit(state, 'ieTemp', 'info', `Starting temp at head (${state.nodes[temp].value}).`);

  while (state.nodes[temp].next !== null) {
    tb.emit(
      state,
      'ieLoop',
      'compare',
      `temp (${state.nodes[temp].value}) has a next node, so keep walking.`,
    );
    temp = state.nodes[temp].next as string;
    state.vars = { newNode: newId, temp };
    state.activeNodes = [temp, newId];
    tb.emit(state, 'ieAdvance', 'visit', `Advanced temp to ${state.nodes[temp].value}.`);
  }

  tb.emit(
    state,
    'ieLoop',
    'compare',
    `temp (${state.nodes[temp].value}) has next == nullptr. Found the tail.`,
  );

  state.nodes[temp].next = newId;
  state.float = {};
  state.activeLinks = [{ from: temp, field: 'next' }];
  const finalState = pruneToChain(state);
  tb.emit(
    { ...state },
    'ieLink',
    'success',
    `Linked temp->next = newNode (${value}).`,
  );
  return tb.build(finalState);
}

export function traceSLLInsertPosition(
  current: LLState,
  pos: number,
  value: number,
): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(
    singlyLinkedListProgram,
    `insertAtPosition(${pos}, ${value})`,
  );
  tb.emit(state, 'ipFn', 'info', `Ready: insertAtPosition(${pos}, ${value}).`);

  if (pos === 0) {
    tb.emit(state, 'ipZero', 'compare', 'pos == 0, so reuse insertAtBeginning().');
    const newId = nextNodeId('s');
    state.nodes[newId] = { id: newId, value, next: state.head };
    state.head = newId;
    const finalState = pruneToChain(state);
    tb.emit(
      { ...finalState, activeNodes: [newId] },
      'ipCallBegin',
      'success',
      `Inserted ${value} at the beginning (position 0).`,
    );
    return tb.build(finalState);
  }

  let temp: string | null = state.head;
  state.vars = { temp };
  state.activeNodes = temp ? [temp] : [];
  tb.emit(
    state,
    'ipTemp',
    'info',
    temp
      ? `Starting temp at head (${state.nodes[temp].value}) to reach position ${pos - 1}.`
      : 'List is empty (temp = nullptr).',
  );

  for (let i = 0; i < pos - 1 && temp !== null; i++) {
    tb.emit(state, 'ipLoop', 'compare', `Step i = ${i}: need to reach node ${pos - 1}.`);
    temp = state.nodes[temp].next;
    state.vars = { temp };
    state.activeNodes = temp ? [temp] : [];
    tb.emit(
      state,
      'ipAdvance',
      'visit',
      temp
        ? `Advanced temp to ${state.nodes[temp].value}.`
        : 'Walked past the end of the list (temp = nullptr).',
    );
  }

  if (temp === null) {
    tb.emit(state, 'ipInvalid', 'compare', 'temp == nullptr: position is out of range.');
    tb.emit(
      pruneToChain(current),
      'ipInvalidMsg',
      'error',
      `Invalid position ${pos}. No node was inserted.`,
    );
    return tb.build(pruneToChain(current));
  }

  const newId = nextNodeId('s');
  state.nodes[newId] = { id: newId, value, next: null };
  state.float[newId] = { slot: pos - 0.35 };
  state.vars = { temp, newNode: newId };
  state.activeNodes = [temp, newId];
  tb.emit(state, 'ipNew', 'visit', `Created newNode(${value}) next to temp (${state.nodes[temp].value}).`);

  const oldNext = state.nodes[temp].next;
  state.nodes[newId].next = oldNext;
  state.activeLinks = [{ from: newId, field: 'next' }];
  tb.emit(
    state,
    'ipLinkNext',
    'write',
    oldNext
      ? `newNode->next = temp->next (${state.nodes[oldNext].value}).`
      : 'newNode->next = nullptr (inserting at the end).',
  );

  state.nodes[temp].next = newId;
  state.float = {};
  state.activeLinks = [{ from: temp, field: 'next' }];
  const finalState = pruneToChain(state);
  tb.emit(
    { ...finalState, activeNodes: [newId], activeLinks: [{ from: temp, field: 'next' }] },
    'ipLinkPrev',
    'success',
    `temp->next = newNode (${value}). Node is now wired into position ${pos}.`,
  );
  return tb.build(finalState);
}

export function traceSLLDeleteBeginning(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, 'deleteAtBeginning()');
  tb.emit(state, 'dbFn', 'info', 'Ready: deleteAtBeginning().');

  if (state.head === null) {
    tb.emit(state, 'dbEmpty', 'compare', 'Checking if head == nullptr.');
    tb.emit(state, 'dbEmptyMsg', 'error', 'List is empty. Nothing to delete.');
    return tb.build(pruneToChain(state));
  }

  const target = state.head;
  const val = state.nodes[target].value;
  state.vars = { temp: target };
  state.activeNodes = [target];
  tb.emit(state, 'dbTemp', 'visit', `Saved temp = head (${val}) so we can free it after relinking.`);

  state.head = state.nodes[target].next;
  state.float[target] = { slot: 0 };
  state.vars = { temp: target };
  tb.emit(
    state,
    'dbHead',
    'write',
    state.head
      ? `Moved head to ${state.nodes[state.head].value}.`
      : 'List is now empty (head = nullptr).',
  );

  state.ghosts = [target];
  tb.emit(state, 'dbDelete', 'success', `Freed temp (${val}) with delete.`);
  return tb.build(pruneToChain(state));
}

export function traceSLLDeleteEnd(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, 'deleteAtEnd()');
  tb.emit(state, 'deFn', 'info', 'Ready: deleteAtEnd().');

  if (state.head === null) {
    tb.emit(state, 'deEmpty', 'compare', 'Checking if head == nullptr.');
    tb.emit(state, 'deEmptyMsg', 'error', 'List is empty. Nothing to delete.');
    return tb.build(pruneToChain(state));
  }

  if (state.nodes[state.head].next === null) {
    const val = state.nodes[state.head].value;
    const onlyId = state.head;
    tb.emit(state, 'deSingle', 'compare', 'Only one node in the list (head->next == nullptr).');
    state.float[onlyId] = { slot: 0 };
    state.ghosts = [onlyId];
    state.head = null;
    tb.emit(state, 'deSingleDelete', 'success', `Deleted ${val} and set head = nullptr.`);
    return tb.build(pruneToChain(state));
  }

  const order = chainIds(state);
  let temp = state.head;
  state.vars = { temp };
  state.activeNodes = [temp];
  tb.emit(state, 'deTemp', 'info', `Starting temp at head (${state.nodes[temp].value}) to find the second-to-last node.`);

  while (state.nodes[temp].next !== null && state.nodes[state.nodes[temp].next as string].next !== null) {
    tb.emit(state, 'deLoop', 'compare', `temp->next is not the tail yet, advancing temp.`);
    temp = state.nodes[temp].next as string;
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'deAdvance', 'visit', `Advanced temp to ${state.nodes[temp].value}.`);
  }

  const lastId = state.nodes[temp].next as string;
  const val = state.nodes[lastId].value;
  state.float[lastId] = { slot: order.length - 1 };
  state.ghosts = [lastId];
  tb.emit(state, 'deDelete', 'write', `Deleted last node temp->next (${val}).`);

  state.nodes[temp].next = null;
  state.vars = { temp };
  state.activeNodes = [temp];
  const finalState = pruneToChain(state);
  tb.emit(
    { ...finalState, activeNodes: [temp] },
    'deUnlink',
    'success',
    `Set temp->next = nullptr so ${state.nodes[temp].value} is the new tail.`,
  );
  return tb.build(finalState);
}

export function traceSLLDeletePosition(current: LLState, pos: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, `deleteAtPosition(${pos})`);
  tb.emit(state, 'dpFn', 'info', `Ready: deleteAtPosition(${pos}).`);

  if (state.head === null) {
    tb.emit(state, 'dpEmpty', 'compare', 'Checking if head == nullptr.');
    tb.emit(state, 'dpEmptyMsg', 'error', 'List is empty. Nothing to delete.');
    return tb.build(pruneToChain(state));
  }

  if (pos === 0) {
    tb.emit(state, 'dpZero', 'compare', 'pos == 0, reusing deleteAtBeginning().');
    const oldHead = state.head;
    const val = state.nodes[oldHead].value;
    state.head = state.nodes[oldHead].next;
    const finalState = pruneToChain(state);
    tb.emit(finalState, 'dpCallBegin', 'success', `Deleted ${val} from position 0.`);
    return tb.build(finalState);
  }

  let temp: string | null = state.head;
  state.vars = { temp };
  state.activeNodes = [temp];
  tb.emit(state, 'dpTemp', 'info', `Starting temp at head (${state.nodes[temp].value}).`);

  for (let i = 0; i < pos - 1 && temp !== null; i++) {
    tb.emit(state, 'dpLoop', 'compare', `Walking to node ${pos - 1} (currently i = ${i}).`);
    temp = state.nodes[temp].next;
    state.vars = { temp };
    state.activeNodes = temp ? [temp] : [];
    tb.emit(
      state,
      'dpAdvance',
      'visit',
      temp ? `Moved temp to ${state.nodes[temp].value}.` : 'Reached nullptr.',
    );
  }

  if (temp === null || state.nodes[temp].next === null) {
    tb.emit(state, 'dpInvalid', 'compare', 'Position is out of range (temp or temp->next is nullptr).');
    tb.emit(pruneToChain(current), 'dpInvalidMsg', 'error', `Invalid position ${pos}. Nothing deleted.`);
    return tb.build(pruneToChain(current));
  }

  const targetId = state.nodes[temp].next as string;
  const targetVal = state.nodes[targetId].value;
  state.vars = { temp, target: targetId };
  state.activeNodes = [targetId];
  tb.emit(state, 'dpTarget', 'visit', `Marked target = temp->next (${targetVal}).`);

  state.float[targetId] = { slot: pos };
  state.nodes[temp].next = state.nodes[targetId].next;
  state.activeLinks = [{ from: temp, field: 'next' }];
  tb.emit(
    state,
    'dpLink',
    'write',
    `Bypassed target: temp->next now skips over ${targetVal}.`,
  );

  state.ghosts = [targetId];
  tb.emit(state, 'dpDelete', 'success', `Deleted target node (${targetVal}).`);
  return tb.build(pruneToChain(state));
}

export function traceSLLSearch(current: LLState, value: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, `search(${value})`);
  tb.emit(state, 'srFn', 'info', `Ready: searching linked list for ${value}.`);

  let temp: string | null = state.head;
  let index = 0;
  state.vars = { temp };
  tb.emit(state, 'srTemp', 'info', temp ? `temp = head (${state.nodes[temp].value}).` : 'List is empty.');
  tb.emit(state, 'srInit', 'info', 'Initialized index = 0.');

  while (temp !== null) {
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'srLoop', 'info', `Visiting index ${index} (data = ${state.nodes[temp].value}).`);

    if (state.nodes[temp].value === value) {
      const finalState = pruneToChain(state);
      finalState.foundId = temp;
      tb.emit(
        { ...finalState, activeNodes: [temp] },
        'srCompare',
        'found',
        `Match! Found ${value} at index ${index}.`,
      );
      return tb.build(pruneToChain(state));
    }

    tb.emit(
      state,
      'srCompare',
      'compare',
      `${state.nodes[temp].value} != ${value}. Following next pointer.`,
    );
    temp = state.nodes[temp].next;
    index += 1;
    state.vars = { temp };
    state.activeNodes = temp ? [temp] : [];
    tb.emit(
      state,
      'srAdvance',
      'visit',
      temp ? `Moved temp to ${state.nodes[temp].value} (index ${index}).` : 'Reached nullptr.',
    );
  }

  tb.emit(pruneToChain(state), 'srNotFound', 'notFound', `${value} was not found in the list.`);
  return tb.build(pruneToChain(state));
}

export function traceSLLTraverse(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(singlyLinkedListProgram, 'traverse()');
  tb.emit(state, 'trFn', 'info', 'Ready: traversing from head to NULL.');

  let temp: string | null = state.head;
  state.vars = { temp };
  tb.emit(state, 'trTemp', 'info', temp ? `Start temp at head (${state.nodes[temp].value}).` : 'List is empty.');

  while (temp !== null) {
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'trLoop', 'info', `temp is not nullptr.`);
    state.output.push(state.nodes[temp].value);
    tb.emit(state, 'trVisit', 'visit', `Printed ${state.nodes[temp].value}.`);
    temp = state.nodes[temp].next;
    state.vars = { temp };
    state.activeLinks = [];
    tb.emit(state, 'trAdvance', 'info', temp ? `Moved temp to ${state.nodes[temp].value}.` : 'Moved temp to nullptr.');
  }

  const finalState = pruneToChain(state);
  tb.emit(
    finalState,
    'trEnd',
    'done',
    finalState.output.length > 0
      ? `Traversal complete: ${finalState.output.join(' -> ')} -> NULL`
      : 'Traversal complete: NULL (empty list).',
  );
  return tb.build(finalState);
}
