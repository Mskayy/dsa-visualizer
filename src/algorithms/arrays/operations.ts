import { arraysProgram, ARRAY_CAPACITY } from '../../data/cpp/arrays';
import { makeIdsForLength, nextNumericId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { ArrayState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function createArrayState(values: number[]): ArrayState {
  const sliced = values.slice(0, ARRAY_CAPACITY);
  return {
    values: sliced,
    ids: makeIdsForLength(sliced.length),
    capacity: ARRAY_CAPACITY,
    roles: {},
    output: [],
  };
}

function cleanState(base: ArrayState): ArrayState {
  return {
    values: base.values.slice(),
    ids: base.ids.slice(),
    capacity: base.capacity,
    roles: {},
    output: [],
  };
}

export function traceArrayAccess(current: ArrayState, index: number): Trace<ArrayState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<ArrayState>(arraysProgram, `access(${index})`);
  tb.emit(state, 'accessFn', 'info', `Ready: access(${index}) will read the slot at index ${index}.`);
  tb.emit(
    { ...state, pointer: { label: 'i', index } },
    'accessBounds',
    'compare',
    `Checking bounds: is ${index} between 0 and ${state.values.length - 1}?`,
  );

  if (index < 0 || index >= state.values.length) {
    tb.emit(
      state,
      'accessInvalid',
      'error',
      `Index ${index} is out of bounds for size n = ${state.values.length}. Returning -1.`,
    );
    return tb.build(state);
  }

  const val = state.values[index];
  const hitState: ArrayState = {
    ...state,
    roles: { [index]: 'found' },
    pointer: { label: 'i', index },
    foundIndex: index,
  };
  tb.emit(hitState, 'accessRead', 'found', `arr[${index}] holds ${val}. Direct index read takes O(1).`, undefined, [index]);
  return tb.build({ ...cleanState(state), roles: { [index]: 'modified' }, pointer: { label: 'i', index } });
}

export function traceArrayUpdate(
  current: ArrayState,
  index: number,
  value: number,
): Trace<ArrayState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<ArrayState>(arraysProgram, `update(${index}, ${value})`);
  tb.emit(state, 'updateFn', 'info', `Ready: update(${index}, ${value}) will overwrite arr[${index}].`);
  tb.emit(state, 'updateBounds', 'compare', `Checking bounds for index ${index} (valid: 0 to ${state.values.length - 1}).`);

  if (index < 0 || index >= state.values.length) {
    tb.emit(state, 'updateInvalid', 'error', `Index ${index} is out of bounds. Update cancelled.`);
    return tb.build(state);
  }

  const oldVal = state.values[index];
  state.values[index] = value;
  const writeState: ArrayState = {
    ...state,
    roles: { [index]: 'modified' },
    pointer: { label: 'i', index },
  };
  tb.emit(
    writeState,
    'updateWrite',
    'write',
    `Updated arr[${index}] from ${oldVal} to ${value}.`,
    { comparisons: 0, swaps: 0, writes: 1 },
    [index],
  );
  tb.emit(writeState, 'updateDone', 'success', `update(${index}, ${value}) complete.`, {
    comparisons: 0,
    swaps: 0,
    writes: 1,
  });
  return tb.build(writeState);
}

export function traceArrayInsert(
  current: ArrayState,
  index: number,
  value: number,
): Trace<ArrayState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<ArrayState>(arraysProgram, `insertAt(${index}, ${value})`);
  let writes = 0;

  tb.emit(state, 'insertFn', 'info', `Ready: insertAt(${index}, ${value}).`);
  tb.emit(
    state,
    'insertFull',
    'compare',
    `Checking capacity: n = ${state.values.length}, CAPACITY = ${state.capacity}.`,
  );

  if (state.values.length >= state.capacity) {
    tb.emit(
      state,
      'insertFullReturn',
      'error',
      `Array is full (n == ${state.capacity}). Cannot insert ${value}.`,
    );
    return tb.build(state);
  }

  tb.emit(
    state,
    'insertBounds',
    'compare',
    `Checking position: is ${index} between 0 and ${state.values.length}?`,
  );

  if (index < 0 || index > state.values.length) {
    tb.emit(
      state,
      'insertInvalid',
      'error',
      `Position ${index} is invalid. Allowed range is 0 to ${state.values.length}.`,
    );
    return tb.build(state);
  }

  const n = state.values.length;
  // Open slot at the end while shifting right-to-left.
  state.values.push(0);
  state.ids.push(nextNumericId());

  for (let i = n; i > index; i--) {
    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i - 1]: 'compare', [i]: 'empty' } },
      'insertLoop',
      'info',
      `Loop at i = ${i}: shifting arr[${i - 1}] (${state.values[i - 1]}) right to index ${i}.`,
      { comparisons: 0, swaps: 0, writes },
      [i - 1, i],
    );

    const movedVal = state.values[i - 1];
    const movedId = state.ids[i - 1];
    state.values[i] = movedVal;
    state.ids[i] = movedId;
    // Temporary placeholder at i - 1 until overwritten.
    state.ids[i - 1] = nextNumericId();
    writes++;

    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i]: 'active', [i - 1]: 'empty' } },
      'insertShift',
      'write',
      `Moved ${movedVal} into arr[${i}].`,
      { comparisons: 0, swaps: 0, writes },
      [i],
    );
  }

  state.values[index] = value;
  state.ids[index] = nextNumericId();
  writes++;

  tb.emit(
    { ...state, pointer: { label: 'idx', index }, roles: { [index]: 'modified' } },
    'insertWrite',
    'write',
    `Placed ${value} into the open slot at arr[${index}].`,
    { comparisons: 0, swaps: 0, writes },
    [index],
  );

  const finalState: ArrayState = {
    ...state,
    roles: { [index]: 'found' },
    pointer: undefined,
  };
  tb.emit(
    finalState,
    'insertGrow',
    'success',
    `Incremented size n to ${state.values.length}. Inserted ${value} at index ${index}.`,
    { comparisons: 0, swaps: 0, writes },
    [index],
  );

  return tb.build({ ...cleanState(state), roles: { [index]: 'modified' } });
}

export function traceArrayDelete(current: ArrayState, index: number): Trace<ArrayState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<ArrayState>(arraysProgram, `deleteAt(${index})`);
  let writes = 0;

  tb.emit(state, 'deleteFn', 'info', `Ready: deleteAt(${index}).`);
  tb.emit(state, 'deleteEmpty', 'compare', `Checking if array is empty (n = ${state.values.length}).`);

  if (state.values.length === 0) {
    tb.emit(state, 'deleteEmptyReturn', 'error', 'Array is empty. Nothing to delete.');
    return tb.build(state);
  }

  tb.emit(
    state,
    'deleteBounds',
    'compare',
    `Checking bounds for index ${index} (valid: 0 to ${state.values.length - 1}).`,
  );

  if (index < 0 || index >= state.values.length) {
    tb.emit(
      state,
      'deleteInvalid',
      'error',
      `Index ${index} is out of bounds. Delete cancelled.`,
    );
    return tb.build(state);
  }

  const removed = state.values[index];
  tb.emit(
    { ...state, roles: { [index]: 'error' }, pointer: { label: 'idx', index } },
    'deleteBounds',
    'info',
    `Removing ${removed} from arr[${index}] by shifting later elements left.`,
    { comparisons: 0, swaps: 0, writes },
    [index],
  );

  const n = state.values.length;
  for (let i = index; i < n - 1; i++) {
    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i + 1]: 'compare', [i]: 'error' } },
      'deleteLoop',
      'info',
      `Loop at i = ${i}: moving arr[${i + 1}] (${state.values[i + 1]}) left into index ${i}.`,
      { comparisons: 0, swaps: 0, writes },
      [i, i + 1],
    );

    state.values[i] = state.values[i + 1];
    state.ids[i] = state.ids[i + 1];
    state.ids[i + 1] = nextNumericId();
    writes++;

    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i]: 'active' } },
      'deleteShift',
      'write',
      `Shifted ${state.values[i]} into arr[${i}].`,
      { comparisons: 0, swaps: 0, writes },
      [i],
    );
  }

  state.values.pop();
  state.ids.pop();

  const finalState: ArrayState = cleanState(state);
  tb.emit(
    finalState,
    'deleteShrink',
    'success',
    `Decremented size n to ${finalState.values.length}. Deleted ${removed} from index ${index}.`,
    { comparisons: 0, swaps: 0, writes },
  );

  return tb.build(finalState);
}

export function traceArrayTraverse(current: ArrayState): Trace<ArrayState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<ArrayState>(arraysProgram, 'traverse()');

  tb.emit(state, 'traverseFn', 'info', `Ready: traversing ${state.values.length} element(s) from index 0.`);

  for (let i = 0; i < state.values.length; i++) {
    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i]: 'compare' } },
      'traverseLoop',
      'info',
      `Loop step i = ${i} (i < ${state.values.length}).`,
    );
    state.output.push(state.values[i]);
    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i]: 'active' } },
      'traverseVisit',
      'visit',
      `Visited arr[${i}] = ${state.values[i]}.`,
      undefined,
      [i],
    );
  }

  tb.emit(
    { ...state, pointer: undefined, roles: {} },
    'traverseDone',
    'done',
    state.values.length > 0
      ? `Traversal complete. Output: ${state.output.join(' ')}`
      : 'Array is empty. Nothing to print.',
  );

  return tb.build(cleanState(state));
}

export function traceArraySearch(current: ArrayState, target: number): Trace<ArrayState> {
  const state = cleanState(current);
  const tb = new TraceBuilder<ArrayState>(arraysProgram, `search(${target})`);
  let comparisons = 0;

  tb.emit(state, 'searchFn', 'info', `Ready: searching for ${target} from index 0.`);

  for (let i = 0; i < state.values.length; i++) {
    tb.emit(
      { ...state, pointer: { label: 'i', index: i }, roles: { [i]: 'compare' } },
      'searchLoop',
      'info',
      `Checking index i = ${i}.`,
      { comparisons, swaps: 0, writes: 0 },
    );

    comparisons++;
    const matched = state.values[i] === target;
    tb.emit(
      {
        ...state,
        pointer: { label: 'i', index: i },
        roles: { [i]: matched ? 'found' : 'compare' },
        foundIndex: matched ? i : undefined,
      },
      'searchCompare',
      matched ? 'found' : 'compare',
      matched
        ? `Match! arr[${i}] == ${target}. Returning index ${i}.`
        : `arr[${i}] is ${state.values[i]}, not ${target}. Continuing.`,
      { comparisons, swaps: 0, writes: 0 },
      [i],
    );

    if (matched) {
      return tb.build({ ...cleanState(state), roles: { [i]: 'found' }, foundIndex: i });
    }
  }

  tb.emit(
    { ...state, pointer: undefined, roles: {} },
    'searchNotFound',
    'notFound',
    `${target} is not in the array. Returning -1.`,
    { comparisons, swaps: 0, writes: 0 },
  );
  return tb.build(cleanState(state));
}
