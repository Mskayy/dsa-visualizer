import { getStackProgram } from '../../data/cpp/stack';
import { nextNumericId } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { StackState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function createStackState(max: number, values: readonly number[] = []): StackState {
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
    top: count - 1,
    roles: {},
    output: [],
  };
}

function clean(s: StackState): StackState {
  return {
    slots: s.slots.slice(),
    ids: s.ids.slice(),
    max: s.max,
    top: s.top,
    roles: {},
    output: [],
    lastValue: s.lastValue,
  };
}

export function traceStackPush(current: StackState, value: number): Trace<StackState> {
  const program = getStackProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<StackState>(program, `push(${value})`);

  tb.emit(state, 'pushFn', 'info', `Ready: push(${value}) onto the stack.`);
  tb.emit(
    state,
    'pushCheck',
    'compare',
    `Checking isFull(): top = ${state.top}, MAX - 1 = ${state.max - 1}.`,
  );

  if (state.top >= state.max - 1) {
    tb.emit(
      { ...state, shake: true, roles: { [state.top]: 'error' } },
      'overflow',
      'error',
      `Stack Overflow! Stack is full (${state.max}/${state.max}). Cannot push ${value}.`,
    );
    return tb.build(clean(state));
  }

  state.top += 1;
  tb.emit(
    { ...state, roles: { [state.top]: 'compare' } },
    'pushInc',
    'info',
    `Incremented top to ${state.top}.`,
    undefined,
    [state.top],
  );

  state.slots[state.top] = value;
  state.ids[state.top] = nextNumericId();
  state.lastValue = value;

  tb.emit(
    { ...state, roles: { [state.top]: 'active' } },
    'pushWrite',
    'success',
    `Wrote stackArr[${state.top}] = ${value}. Stack size is now ${state.top + 1}/${state.max}.`,
    undefined,
    [state.top],
  );

  return tb.build(clean(state));
}

export function traceStackPop(current: StackState): Trace<StackState> {
  const program = getStackProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<StackState>(program, 'pop()');

  tb.emit(state, 'popFn', 'info', 'Ready: pop() removes the top element.');
  tb.emit(
    state,
    'popCheck',
    'compare',
    `Checking isEmpty(): top = ${state.top}.`,
  );

  if (state.top === -1) {
    tb.emit(
      { ...state, shake: true },
      'underflow',
      'error',
      'Stack Underflow! Stack is empty (top == -1). Nothing to pop.',
    );
    return tb.build(clean(state));
  }

  const value = state.slots[state.top] as number;
  tb.emit(
    { ...state, roles: { [state.top]: 'active' } },
    'popRead',
    'visit',
    `Read top value stackArr[${state.top}] = ${value}.`,
    undefined,
    [state.top],
  );

  const oldTop = state.top;
  state.slots[oldTop] = null;
  state.ids[oldTop] = null;
  state.top -= 1;
  state.lastValue = value;

  tb.emit(
    state,
    'popDec',
    'write',
    `Decremented top to ${state.top}.`,
  );

  tb.emit(
    state,
    'popReturn',
    'success',
    `Returned ${value}. Stack size is now ${state.top + 1}/${state.max}.`,
  );

  return tb.build(clean(state));
}

export function traceStackPeek(current: StackState): Trace<StackState> {
  const program = getStackProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<StackState>(program, 'peek()');

  tb.emit(state, 'peekFn', 'info', 'Ready: peek() inspects the top value without removing it.');
  tb.emit(state, 'peekCheck', 'compare', `Checking isEmpty(): top = ${state.top}.`);

  if (state.top === -1) {
    tb.emit({ ...state, shake: true }, 'peekEmpty', 'error', 'Stack is empty. Returning -1.');
    return tb.build(clean(state));
  }

  const value = state.slots[state.top] as number;
  tb.emit(
    { ...state, roles: { [state.top]: 'found' } },
    'peekReturn',
    'found',
    `Top element is stackArr[${state.top}] = ${value}. Stack is unchanged.`,
    undefined,
    [state.top],
  );
  return tb.build(clean(state));
}

export function traceStackDisplay(current: StackState): Trace<StackState> {
  const program = getStackProgram(current.max);
  const state = clean(current);
  const tb = new TraceBuilder<StackState>(program, 'display()');

  tb.emit(state, 'displayFn', 'info', 'Ready: printing elements from top down to index 0.');

  if (state.top === -1) {
    tb.emit(state, 'displayEmpty', 'info', 'Stack is empty. Nothing to display.');
    return tb.build(clean(state));
  }

  for (let i = state.top; i >= 0; i--) {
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
      `Printed stackArr[${i}] = ${val}.`,
      undefined,
      [i],
    );
  }

  tb.emit(
    state,
    'displayLoop',
    'done',
    `Display complete (top to bottom): ${state.output.join(' ')}`,
  );
  return tb.build({ ...clean(state), output: state.output.slice() });
}
