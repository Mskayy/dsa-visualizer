import { getQueueProgram } from '../../data/cpp/queue';
import { nextNumericId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { QueueState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function createQueueState(max: number, values: readonly number[] = []): QueueState {
  const slots: Array<number | null> = Array.from({ length: max }, () => null);
  const ids: Array<number | null> = Array.from({ length: max }, () => null);
  const count = Math.min(values.length, max);
  for (let i = 0; i < count; i++) {
    slots[i] = values[i];
    ids[i] = nextNumericId();
  }
  return {
    slots,
    ids,
    max,
    front: count > 0 ? 0 : -1,
    rear: count > 0 ? count - 1 : -1,
    roles: {},
    output: [],
  };
}

function clean(s: QueueState): QueueState {
  return {
    slots: s.slots.slice(),
    ids: s.ids.slice(),
    max: s.max,
    front: s.front,
    rear: s.rear,
    roles: {},
    output: [],
    lastValue: s.lastValue,
  };
}

export function traceQueueEnqueue(current: QueueState, value: number): Trace<QueueState> {
  const program = getQueueProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<QueueState>(program, `enqueue(${value})`);

  tb.emit(state, 'enqFn', 'info', `Ready: enqueue(${value}) at the rear of the queue.`);
  tb.emit(
    state,
    'enqCheck',
    'compare',
    `Checking if rear == MAX - 1 (${state.rear} == ${state.max - 1}).`,
  );

  if (state.rear >= state.max - 1) {
    const wasted = state.front > 0 ? state.front : 0;
    const msg =
      wasted > 0
        ? `Queue is full! Rear reached the last slot. The ${wasted} slot(s) before front are wasted in a linear queue; a circular queue reuses them.`
        : `Queue is full! All ${state.max} slots are occupied. Cannot enqueue ${value}.`;
    tb.emit(
      { ...state, shake: true, roles: { [state.rear]: 'error' } },
      'full',
      'error',
      msg,
    );
    return tb.build(clean(state));
  }

  if (state.front === -1) {
    state.front = 0;
    tb.emit(
      state,
      'enqFirst',
      'info',
      'Queue was empty, so set front = 0.',
    );
  }

  state.rear += 1;
  tb.emit(
    { ...state, roles: { [state.rear]: 'compare' } },
    'enqInc',
    'info',
    `Incremented rear to ${state.rear}.`,
    undefined,
    [state.rear],
  );

  state.slots[state.rear] = value;
  state.ids[state.rear] = nextNumericId();
  state.lastValue = value;

  tb.emit(
    { ...state, roles: { [state.rear]: 'active' } },
    'enqWrite',
    'success',
    `Enqueued ${value} at queueArr[${state.rear}].`,
    undefined,
    [state.rear],
  );

  return tb.build(clean(state));
}

export function traceQueueDequeue(current: QueueState): Trace<QueueState> {
  const program = getQueueProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<QueueState>(program, 'dequeue()');

  tb.emit(state, 'deqFn', 'info', 'Ready: dequeue() removes the element at front.');
  tb.emit(
    state,
    'deqCheck',
    'compare',
    `Checking if front == -1 (front = ${state.front}).`,
  );

  if (state.front === -1) {
    tb.emit(
      { ...state, shake: true },
      'empty',
      'error',
      'Queue is empty (front == -1). Nothing to dequeue.',
    );
    return tb.build(clean(state));
  }

  const value = state.slots[state.front] as number;
  tb.emit(
    { ...state, roles: { [state.front]: 'active' } },
    'deqRead',
    'visit',
    `Read front value queueArr[${state.front}] = ${value}.`,
    undefined,
    [state.front],
  );

  const oldFront = state.front;
  state.slots[oldFront] = null;
  state.ids[oldFront] = null;
  state.front += 1;
  state.lastValue = value;

  tb.emit(
    state,
    'deqInc',
    'write',
    `Incremented front to ${state.front}. Slot ${oldFront} is now unused.`,
  );

  if (state.front > state.rear) {
    state.front = -1;
    state.rear = -1;
    tb.emit(
      state,
      'deqReset',
      'info',
      'front > rear means the queue is now empty. Reset both front and rear to -1.',
    );
  }

  tb.emit(state, 'deqReturn', 'success', `Dequeued and returned ${value}.`);
  return tb.build(clean(state));
}

export function traceQueueFront(current: QueueState): Trace<QueueState> {
  const program = getQueueProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<QueueState>(program, 'getFront()');

  tb.emit(state, 'frontFn', 'info', 'Ready: reading front value.');
  tb.emit(state, 'frontCheck', 'compare', `Checking if front == -1 (front = ${state.front}).`);

  if (state.front === -1) {
    tb.emit({ ...state, shake: true }, 'frontEmpty', 'error', 'Queue is empty. Returning -1.');
    return tb.build(clean(state));
  }

  const value = state.slots[state.front] as number;
  tb.emit(
    { ...state, roles: { [state.front]: 'found' } },
    'frontReturn',
    'found',
    `Front element is queueArr[${state.front}] = ${value}.`,
    undefined,
    [state.front],
  );
  return tb.build(clean(state));
}

export function traceQueueRear(current: QueueState): Trace<QueueState> {
  const program = getQueueProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<QueueState>(program, 'getRear()');

  tb.emit(state, 'rearFn', 'info', 'Ready: reading rear value.');
  tb.emit(state, 'rearCheck', 'compare', `Checking if rear == -1 (rear = ${state.rear}).`);

  if (state.rear === -1) {
    tb.emit({ ...state, shake: true }, 'rearEmpty', 'error', 'Queue is empty. Returning -1.');
    return tb.build(clean(state));
  }

  const value = state.slots[state.rear] as number;
  tb.emit(
    { ...state, roles: { [state.rear]: 'found' } },
    'rearReturn',
    'found',
    `Rear element is queueArr[${state.rear}] = ${value}.`,
    undefined,
    [state.rear],
  );
  return tb.build(clean(state));
}

export function traceQueueDisplay(current: QueueState): Trace<QueueState> {
  const program = getQueueProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<QueueState>(program, 'display()');

  tb.emit(state, 'displayFn', 'info', 'Ready: displaying queue from front to rear.');

  if (state.front === -1) {
    tb.emit(state, 'displayEmpty', 'info', 'Queue is empty. Nothing to display.');
    return tb.build(clean(state));
  }

  for (let i = state.front; i <= state.rear; i++) {
    tb.emit(
      { ...state, roles: { [i]: 'compare' } },
      'displayLoop',
      'info',
      `Loop at index i = ${i}.`,
      undefined,
      [i],
    );
    const val = state.slots[i] as number;
    state.output.push(val);
    tb.emit(
      { ...state, roles: { [i]: 'active' } },
      'displayVisit',
      'visit',
      `Printed queueArr[${i}] = ${val}.`,
      undefined,
      [i],
    );
  }

  tb.emit(
    state,
    'displayLoop',
    'done',
    `Display complete (front to rear): ${state.output.join(' ')}`,
  );
  return tb.build({ ...clean(state), output: state.output.slice() });
}
