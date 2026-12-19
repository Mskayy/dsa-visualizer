import { getCircularQueueProgram } from '../../data/cpp/circularQueue';
import { nextNumericId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { CircularQueueState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function createCircularQueueState(
  max: number,
  values: readonly number[] = [],
): CircularQueueState {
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

export function circularQueueSize(s: CircularQueueState): number {
  if (s.front === -1) return 0;
  return ((s.rear - s.front + s.max) % s.max) + 1;
}

export function isCircularQueueFull(s: CircularQueueState): boolean {
  return s.front !== -1 && (s.rear + 1) % s.max === s.front;
}

function clean(s: CircularQueueState): CircularQueueState {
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

export function traceCircularEnqueue(
  current: CircularQueueState,
  value: number,
): Trace<CircularQueueState> {
  const program = getCircularQueueProgram(current.max);
  const state = clean(current);
  const max = state.max;
  const tb = new TraceBuilder<CircularQueueState>(program, `enqueue(${value})`);

  tb.emit(state, 'enqFn', 'info', `Ready: enqueue(${value}) into the circular ring.`);

  const nextRear = (state.rear + 1) % max;
  tb.emit(
    state,
    'enqCheck',
    'compare',
    `Checking full condition: (rear + 1) % ${max} = ${nextRear}, front = ${state.front}.`,
  );

  if (state.front !== -1 && nextRear === state.front) {
    tb.emit(
      { ...state, shake: true, roles: { [state.rear]: 'error' } },
      'full',
      'error',
      `Circular queue is full (${max}/${max}). Cannot enqueue ${value}.`,
    );
    return tb.build(clean(state));
  }

  if (state.front === -1) {
    state.front = 0;
    tb.emit(state, 'enqFirst', 'info', 'Queue was empty, so set front = 0.');
  }

  const prevRear = state.rear;
  const wrapped = prevRear !== -1 && nextRear < prevRear;
  state.rear = nextRear;

  tb.emit(
    {
      ...state,
      roles: { [state.rear]: 'compare' },
      wrapArc: wrapped
        ? {
            from: prevRear,
            to: state.rear,
            label: `rear = (${prevRear} + 1) % ${max} = ${state.rear}`,
          }
        : undefined,
    },
    'enqMove',
    'info',
    wrapped
      ? `rear = (${prevRear} + 1) % ${max} = ${state.rear}, so it wraps to the start.`
      : `Moved rear = (${prevRear} + 1) % ${max} = ${state.rear}.`,
    undefined,
    [state.rear],
  );

  state.slots[state.rear] = value;
  state.ids[state.rear] = nextNumericId();
  state.lastValue = value;

  tb.emit(
    {
      ...state,
      roles: { [state.rear]: 'active' },
      wrapArc: wrapped
        ? {
            from: prevRear,
            to: state.rear,
            label: `Wrapped ${prevRear} → ${state.rear}`,
          }
        : undefined,
    },
    'enqWrite',
    'success',
    `Stored cq[${state.rear}] = ${value}. Size is now ${circularQueueSize(state)}/${max}.`,
    undefined,
    [state.rear],
  );

  return tb.build(clean(state));
}

export function traceCircularDequeue(
  current: CircularQueueState,
): Trace<CircularQueueState> {
  const program = getCircularQueueProgram(current.max);
  const state = clean(current);
  const max = state.max;
  const tb = new TraceBuilder<CircularQueueState>(program, 'dequeue()');

  tb.emit(state, 'deqFn', 'info', 'Ready: dequeue() removes cq[front].');
  tb.emit(state, 'deqCheck', 'compare', `Checking if front == -1 (front = ${state.front}).`);

  if (state.front === -1) {
    tb.emit(
      { ...state, shake: true },
      'empty',
      'error',
      'Circular queue is empty. Nothing to dequeue.',
    );
    return tb.build(clean(state));
  }

  const value = state.slots[state.front] as number;
  tb.emit(
    { ...state, roles: { [state.front]: 'active' } },
    'deqRead',
    'visit',
    `Read front value cq[${state.front}] = ${value}.`,
    undefined,
    [state.front],
  );

  const oldFront = state.front;
  state.slots[oldFront] = null;
  state.ids[oldFront] = null;
  state.lastValue = value;

  tb.emit(
    state,
    'deqLast',
    'compare',
    `Checking if this was the only element (front ${oldFront} == rear ${state.rear}).`,
  );

  if (oldFront === state.rear) {
    state.front = -1;
    state.rear = -1;
    tb.emit(
      state,
      'deqResetBoth',
      'info',
      'Removed the last element. Reset both front and rear to -1.',
    );
  } else {
    const nextFront = (oldFront + 1) % max;
    const wrapped = nextFront < oldFront;
    state.front = nextFront;
    tb.emit(
      {
        ...state,
        wrapArc: wrapped
          ? {
              from: oldFront,
              to: nextFront,
              label: `front = (${oldFront} + 1) % ${max} = ${nextFront}`,
            }
          : undefined,
      },
      'deqMove',
      'write',
      wrapped
        ? `front = (${oldFront} + 1) % ${max} = ${nextFront}, so front wraps around to the start.`
        : `Moved front = (${oldFront} + 1) % ${max} = ${nextFront}.`,
    );
  }

  tb.emit(
    state,
    'deqReturn',
    'success',
    `Returned ${value}. Size is now ${circularQueueSize(state)}/${max}.`,
  );

  return tb.build(clean(state));
}

export function traceCircularPeek(current: CircularQueueState): Trace<CircularQueueState> {
  const program = getCircularQueueProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<CircularQueueState>(program, 'peek()');

  tb.emit(state, 'peekFn', 'info', 'Ready: peek() reads cq[front] without removing it.');
  tb.emit(state, 'peekCheck', 'compare', `Checking if front == -1 (front = ${state.front}).`);

  if (state.front === -1) {
    tb.emit({ ...state, shake: true }, 'peekEmpty', 'error', 'Circular queue is empty. Returning -1.');
    return tb.build(clean(state));
  }

  const value = state.slots[state.front] as number;
  tb.emit(
    { ...state, roles: { [state.front]: 'found' } },
    'peekReturn',
    'found',
    `Front element is cq[${state.front}] = ${value}.`,
    undefined,
    [state.front],
  );
  return tb.build(clean(state));
}

export function traceCircularDisplay(
  current: CircularQueueState,
): Trace<CircularQueueState> {
  const program = getCircularQueueProgram(current.max);
  const state = clean(current);
  const max = state.max;
  const tb = new TraceBuilder<CircularQueueState>(program, 'display()');

  tb.emit(state, 'displayFn', 'info', 'Ready: walking from front around the ring until rear.');

  if (state.front === -1) {
    tb.emit(state, 'displayEmpty', 'info', 'Circular queue is empty.');
    return tb.build(clean(state));
  }

  let i = state.front;
  tb.emit(
    { ...state, roles: { [i]: 'compare' } },
    'displayInit',
    'info',
    `Start at i = front (${i}).`,
  );

  let guard = 0;
  while (guard++ <= max) {
    const val = state.slots[i] as number;
    state.output.push(val);
    tb.emit(
      { ...state, roles: { [i]: 'active' } },
      'displayVisit',
      'visit',
      `Printed cq[${i}] = ${val}.`,
      undefined,
      [i],
    );

    if (i === state.rear) {
      tb.emit(
        state,
        'displayStop',
        'done',
        `Reached rear (${state.rear}). Output: ${state.output.join(' ')}`,
      );
      break;
    }

    const next = (i + 1) % max;
    const wrapped = next < i;
    i = next;
    tb.emit(
      {
        ...state,
        roles: { [i]: 'compare' },
        wrapArc: wrapped
          ? { from: max - 1, to: 0, label: `i = (${max - 1} + 1) % ${max} = 0` }
          : undefined,
      },
      'displayNext',
      'info',
      wrapped
        ? `Wrapped i around to index 0.`
        : `Advanced i to index ${i}.`,
    );
  }

  return tb.build({ ...clean(state), output: state.output.slice() });
}
