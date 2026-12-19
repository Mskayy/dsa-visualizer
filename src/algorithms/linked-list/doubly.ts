import { doublyLinkedListProgram } from '../../data/cpp/doublyLinkedList';
import { nextNodeId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { LLNodeData, LLState } from '../../types/structures';
import { TraceBuilder } from '../trace';
import { chainIds } from './singly';

export const DLL_MAX_NODES = 7;

export function createDLLState(values: readonly number[]): LLState {
  const nodes: Record<string, LLNodeData> = {};
  let head: string | null = null;
  let prevId: string | null = null;

  for (const v of values.slice(0, DLL_MAX_NODES)) {
    const id = nextNodeId('d');
    nodes[id] = { id, value: v, prev: prevId, next: null };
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
  };
}

export function traceDLLInsertBeginning(current: LLState, value: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, `insertAtBeginning(${value})`);
  tb.emit(state, 'ibFn', 'info', `Ready: insertAtBeginning(${value}).`);

  const newId = nextNodeId('d');
  state.nodes[newId] = { id: newId, value, prev: null, next: null };
  state.float[newId] = { slot: -0.6 };
  state.vars = { newNode: newId };
  state.activeNodes = [newId];
  tb.emit(state, 'ibNew', 'visit', `Created newNode(${value}) with prev = nullptr and next = nullptr.`);

  state.nodes[newId].next = state.head;
  state.activeLinks = [{ from: newId, field: 'next' }];
  tb.emit(
    state,
    'ibLink',
    'write',
    state.head
      ? `newNode->next = head (${state.nodes[state.head].value}).`
      : 'List is empty, so newNode->next stays nullptr.',
  );

  if (state.head !== null) {
    state.nodes[state.head].prev = newId;
    state.activeLinks = [{ from: state.head, field: 'prev' }];
    tb.emit(
      state,
      'ibPrev',
      'write',
      `head->prev = newNode: ${state.nodes[state.head].value} now points back to ${value}.`,
    );
  }

  state.head = newId;
  const finalState = pruneToChain(state);
  tb.emit(
    { ...finalState, activeNodes: [newId] },
    'ibHead',
    'success',
    `Moved head to newNode (${value}). Both next and prev are consistent.`,
  );
  return tb.build(finalState);
}

export function traceDLLInsertEnd(current: LLState, value: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, `insertAtEnd(${value})`);
  tb.emit(state, 'ieFn', 'info', `Ready: insertAtEnd(${value}).`);

  const len = chainIds(state).length;
  const newId = nextNodeId('d');
  state.nodes[newId] = { id: newId, value, prev: null, next: null };
  state.float[newId] = { slot: len === 0 ? 0 : len + 0.1 };
  state.vars = { newNode: newId };
  state.activeNodes = [newId];
  tb.emit(state, 'ieNew', 'visit', `Created newNode(${value}) with prev = nullptr and next = nullptr.`);

  if (state.head === null) {
    tb.emit(state, 'ieEmpty', 'compare', 'List is empty (head == nullptr).');
    state.head = newId;
    const finalState = pruneToChain(state);
    tb.emit({ ...finalState, activeNodes: [newId] }, 'ieHead', 'success', `Set head = newNode (${value}).`);
    return tb.build(finalState);
  }

  let temp: string = state.head;
  state.vars = { newNode: newId, temp };
  state.activeNodes = [temp, newId];
  tb.emit(state, 'ieTemp', 'info', `Starting temp at head (${state.nodes[temp].value}).`);

  while (state.nodes[temp].next !== null) {
    tb.emit(state, 'ieLoop', 'compare', `temp (${state.nodes[temp].value}) is not the tail yet.`);
    temp = state.nodes[temp].next as string;
    state.vars = { newNode: newId, temp };
    state.activeNodes = [temp, newId];
    tb.emit(state, 'ieAdvance', 'visit', `Moved temp to ${state.nodes[temp].value}.`);
  }

  state.nodes[temp].next = newId;
  state.activeLinks = [{ from: temp, field: 'next' }];
  tb.emit(
    state,
    'ieLink',
    'write',
    `temp->next = newNode: ${state.nodes[temp].value}'s next now points to ${value}.`,
  );

  state.nodes[newId].prev = temp;
  state.activeLinks = [{ from: newId, field: 'prev' }];
  const finalState = pruneToChain(state);
  tb.emit(
    { ...finalState, activeNodes: [newId], activeLinks: [{ from: newId, field: 'prev' }] },
    'iePrev',
    'success',
    `newNode->prev = temp: ${value}'s prev now points back to ${state.nodes[temp].value}.`,
  );
  return tb.build(finalState);
}

export function traceDLLInsertPosition(
  current: LLState,
  pos: number,
  value: number,
): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(
    doublyLinkedListProgram,
    `insertAtPosition(${pos}, ${value})`,
  );
  tb.emit(state, 'ipFn', 'info', `Ready: insertAtPosition(${pos}, ${value}).`);

  if (pos === 0) {
    tb.emit(state, 'ipZero', 'compare', 'pos == 0, calling insertAtBeginning().');
    const newId = nextNodeId('d');
    state.nodes[newId] = { id: newId, value, prev: null, next: state.head };
    if (state.head) state.nodes[state.head].prev = newId;
    state.head = newId;
    const finalState = pruneToChain(state);
    tb.emit({ ...finalState, activeNodes: [newId] }, 'ipCallBegin', 'success', `Inserted ${value} at position 0.`);
    return tb.build(finalState);
  }

  let temp: string | null = state.head;
  state.vars = { temp };
  state.activeNodes = temp ? [temp] : [];
  tb.emit(state, 'ipTemp', 'info', temp ? `Start temp at head (${state.nodes[temp].value}).` : 'List is empty.');

  for (let i = 0; i < pos - 1 && temp !== null; i++) {
    tb.emit(state, 'ipLoop', 'compare', `Walking to position ${pos - 1} (i = ${i}).`);
    temp = state.nodes[temp].next;
    state.vars = { temp };
    state.activeNodes = temp ? [temp] : [];
    tb.emit(
      state,
      'ipAdvance',
      'visit',
      temp ? `Moved temp to ${state.nodes[temp].value}.` : 'Reached nullptr.',
    );
  }

  if (temp === null) {
    tb.emit(state, 'ipInvalid', 'compare', 'temp == nullptr: invalid position.');
    tb.emit(pruneToChain(current), 'ipInvalidMsg', 'error', `Invalid position ${pos}. Nothing inserted.`);
    return tb.build(pruneToChain(current));
  }

  const newId = nextNodeId('d');
  state.nodes[newId] = { id: newId, value, prev: null, next: null };
  state.float[newId] = { slot: pos - 0.35 };
  state.vars = { temp, newNode: newId };
  state.activeNodes = [temp, newId];
  tb.emit(state, 'ipNew', 'visit', `Created newNode(${value}) ready to wire into position ${pos}.`);

  const succId = state.nodes[temp].next;
  state.nodes[newId].next = succId;
  state.activeLinks = [{ from: newId, field: 'next' }];
  tb.emit(
    state,
    'ipNext',
    'write',
    succId
      ? `newNode->next = temp->next: ${value}'s next now points to ${state.nodes[succId].value}.`
      : 'newNode->next = nullptr (inserting at the tail).',
  );

  state.nodes[newId].prev = temp;
  state.activeLinks = [{ from: newId, field: 'prev' }];
  tb.emit(
    state,
    'ipPrev',
    'write',
    `newNode->prev = temp: ${value}'s prev now points back to ${state.nodes[temp].value}.`,
  );

  if (succId !== null) {
    state.nodes[succId].prev = newId;
    state.activeLinks = [{ from: succId, field: 'prev' }];
    tb.emit(
      state,
      'ipFixPrev',
      'write',
      `temp->next->prev = newNode: ${state.nodes[succId].value}'s prev now points back to ${value}.`,
    );
  }

  state.nodes[temp].next = newId;
  const finalState = pruneToChain(state);
  tb.emit(
    { ...finalState, activeNodes: [newId], activeLinks: [{ from: temp, field: 'next' }] },
    'ipLink',
    'success',
    `temp->next = newNode: ${state.nodes[temp].value}'s next now points to ${value}.`,
  );
  return tb.build(finalState);
}

export function traceDLLDeleteBeginning(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, 'deleteAtBeginning()');
  tb.emit(state, 'dbFn', 'info', 'Ready: deleteAtBeginning().');

  if (state.head === null) {
    tb.emit(state, 'dbEmpty', 'compare', 'Checking if head == nullptr.');
    tb.emit(state, 'dbEmptyMsg', 'error', 'List is empty. Nothing to delete.');
    return tb.build(pruneToChain(state));
  }

  const oldHead = state.head;
  const val = state.nodes[oldHead].value;
  state.vars = { temp: oldHead };
  state.activeNodes = [oldHead];
  tb.emit(state, 'dbTemp', 'visit', `Saved temp = head (${val}).`);

  state.float[oldHead] = { slot: 0 };
  state.head = state.nodes[oldHead].next;
  tb.emit(
    state,
    'dbHead',
    'write',
    state.head ? `Moved head to ${state.nodes[state.head].value}.` : 'List is now empty.',
  );

  if (state.head !== null) {
    state.nodes[state.head].prev = null;
    state.activeLinks = [{ from: state.head, field: 'prev' }];
    tb.emit(
      state,
      'dbFixPrev',
      'write',
      `Set head->prev = nullptr on ${state.nodes[state.head].value}.`,
    );
  }

  state.ghosts = [oldHead];
  tb.emit(state, 'dbDelete', 'success', `Deleted temp (${val}).`);
  return tb.build(pruneToChain(state));
}

export function traceDLLDeleteEnd(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, 'deleteAtEnd()');
  tb.emit(state, 'deFn', 'info', 'Ready: deleteAtEnd().');

  if (state.head === null) {
    tb.emit(state, 'deEmpty', 'compare', 'Checking if head == nullptr.');
    tb.emit(state, 'deEmptyMsg', 'error', 'List is empty. Nothing to delete.');
    return tb.build(pruneToChain(state));
  }

  if (state.nodes[state.head].next === null) {
    const onlyId = state.head;
    const val = state.nodes[onlyId].value;
    tb.emit(state, 'deSingle', 'compare', 'Only one node in the list.');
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
  tb.emit(state, 'deTemp', 'info', `Starting temp at head (${state.nodes[temp].value}).`);

  while (state.nodes[temp].next !== null) {
    tb.emit(state, 'deLoop', 'compare', `Moving temp toward the tail.`);
    temp = state.nodes[temp].next as string;
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'deAdvance', 'visit', `Moved temp to ${state.nodes[temp].value}.`);
  }

  const val = state.nodes[temp].value;
  const prevId = state.nodes[temp].prev as string;
  state.float[temp] = { slot: order.length - 1 };
  state.nodes[prevId].next = null;
  state.activeLinks = [{ from: prevId, field: 'next' }];
  tb.emit(
    state,
    'deUnlink',
    'write',
    `temp->prev->next = nullptr: ${state.nodes[prevId].value} is now the tail.`,
  );

  state.ghosts = [temp];
  tb.emit(state, 'deDelete', 'success', `Deleted tail node (${val}).`);
  return tb.build(pruneToChain(state));
}

export function traceDLLDeletePosition(current: LLState, pos: number): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, `deleteAtPosition(${pos})`);
  tb.emit(state, 'dpFn', 'info', `Ready: deleteAtPosition(${pos}).`);

  if (state.head === null) {
    tb.emit(state, 'dpEmpty', 'compare', 'Checking if head == nullptr.');
    tb.emit(state, 'dpEmptyMsg', 'error', 'List is empty. Nothing to delete.');
    return tb.build(pruneToChain(state));
  }

  if (pos === 0) {
    tb.emit(state, 'dpZero', 'compare', 'pos == 0, calling deleteAtBeginning().');
    const oldHead = state.head;
    const val = state.nodes[oldHead].value;
    state.head = state.nodes[oldHead].next;
    if (state.head) state.nodes[state.head].prev = null;
    const finalState = pruneToChain(state);
    tb.emit(finalState, 'dpCallBegin', 'success', `Deleted ${val} from position 0.`);
    return tb.build(finalState);
  }

  let temp: string | null = state.head;
  state.vars = { temp };
  state.activeNodes = [temp];
  tb.emit(state, 'dpTemp', 'info', `Starting temp at head (${state.nodes[temp].value}).`);

  for (let i = 0; i < pos && temp !== null; i++) {
    tb.emit(state, 'dpLoop', 'compare', `Walking to position ${pos} (i = ${i}).`);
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

  if (temp === null) {
    tb.emit(state, 'dpInvalid', 'compare', 'temp == nullptr: position is out of range.');
    tb.emit(pruneToChain(current), 'dpInvalidMsg', 'error', `Invalid position ${pos}. Nothing deleted.`);
    return tb.build(pruneToChain(current));
  }

  const val = state.nodes[temp].value;
  const prevId = state.nodes[temp].prev as string;
  const nextId = state.nodes[temp].next;

  state.float[temp] = { slot: pos };
  state.nodes[prevId].next = nextId;
  state.activeLinks = [{ from: prevId, field: 'next' }];
  tb.emit(
    state,
    'dpLinkNext',
    'write',
    nextId
      ? `temp->prev->next = temp->next: ${state.nodes[prevId].value}'s next now points to ${state.nodes[nextId].value}.`
      : `temp->prev->next = nullptr: ${state.nodes[prevId].value} becomes the new tail.`,
  );

  if (nextId !== null) {
    state.nodes[nextId].prev = prevId;
    state.activeLinks = [{ from: nextId, field: 'prev' }];
    tb.emit(
      state,
      'dpLinkPrev',
      'write',
      `temp->next->prev = temp->prev: ${state.nodes[nextId].value}'s prev now points back to ${state.nodes[prevId].value}.`,
    );
  }

  state.ghosts = [temp];
  tb.emit(state, 'dpDelete', 'success', `Deleted node (${val}) at position ${pos}.`);
  return tb.build(pruneToChain(state));
}

export function traceDLLForward(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, 'traverseForward()');
  tb.emit(state, 'fwdFn', 'info', 'Ready: traversing forward using next pointers.');

  let temp: string | null = state.head;
  state.vars = { temp };
  tb.emit(state, 'fwdTemp', 'info', temp ? `Start at head (${state.nodes[temp].value}).` : 'List is empty.');

  while (temp !== null) {
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'fwdLoop', 'info', 'temp != nullptr.');
    state.output.push(state.nodes[temp].value);
    tb.emit(state, 'fwdVisit', 'visit', `Printed ${state.nodes[temp].value}.`);
    temp = state.nodes[temp].next;
    state.vars = { temp };
    tb.emit(state, 'fwdAdvance', 'info', temp ? `Followed next to ${state.nodes[temp].value}.` : 'Reached nullptr.');
  }

  const finalState = pruneToChain(state);
  tb.emit(
    finalState,
    'fwdEnd',
    'done',
    finalState.output.length > 0
      ? `Forward traversal: ${finalState.output.join(' <-> ')} <-> NULL`
      : 'Forward traversal: NULL',
  );
  return tb.build(finalState);
}

export function traceDLLBackward(current: LLState): Trace<LLState> {
  const state = cloneBase(current);
  const tb = new TraceBuilder<LLState>(doublyLinkedListProgram, 'traverseBackward()');
  tb.emit(state, 'bwdFn', 'info', 'Ready: walking to the tail, then back using prev pointers.');

  if (state.head === null) {
    tb.emit(state, 'bwdEmpty', 'done', 'List is empty: NULL.');
    return tb.build(pruneToChain(state));
  }

  let temp: string | null = state.head;
  state.vars = { temp };
  state.activeNodes = [temp];
  tb.emit(state, 'bwdTemp', 'info', `Start temp at head (${state.nodes[temp].value}).`);

  while (state.nodes[temp].next !== null) {
    tb.emit(state, 'bwdToTail', 'info', 'Finding the tail node via next.');
    temp = state.nodes[temp].next as string;
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'bwdNext', 'visit', `Moved temp to ${state.nodes[temp].value}.`);
  }

  while (temp !== null) {
    state.vars = { temp };
    state.activeNodes = [temp];
    tb.emit(state, 'bwdLoop', 'info', `temp != nullptr.`);
    state.output.push(state.nodes[temp].value);
    tb.emit(state, 'bwdVisit', 'visit', `Printed ${state.nodes[temp].value}.`);
    temp = state.nodes[temp].prev ?? null;
    state.vars = { temp };
    tb.emit(state, 'bwdPrev', 'info', temp ? `Followed prev back to ${state.nodes[temp].value}.` : 'Reached nullptr before head.');
  }

  const finalState = pruneToChain(state);
  tb.emit(
    finalState,
    'bwdEnd',
    'done',
    `Backward traversal: ${finalState.output.join(' <-> ')} <-> NULL`,
  );
  return tb.build(finalState);
}
