import { linearSearchProgram } from '../../data/cpp/searching';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { SearchState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceLinearSearch(values: readonly number[], target: number): Trace<SearchState> {
  const state: SearchState = {
    values: values.slice(),
    ids: makeIdsForLength(values.length),
    target,
    eliminated: [],
    comparisons: 0,
  };

  const tb = new TraceBuilder<SearchState>(linearSearchProgram, `linearSearch(${target})`);
  tb.emit(
    state,
    'fn',
    'info',
    `Ready: scanning ${values.length} element(s) left to right for ${target}.`,
    { comparisons: 0, swaps: 0, writes: 0 },
  );

  for (let i = 0; i < values.length; i++) {
    state.checking = i;
    tb.emit(
      state,
      'loop',
      'info',
      `Index i = ${i}. Checking if arr[${i}] equals ${target}.`,
      { comparisons: state.comparisons, swaps: 0, writes: 0 },
      [i],
    );

    state.comparisons += 1;
    if (values[i] === target) {
      state.found = i;
      tb.emit(
        state,
        'compare',
        'compare',
        `Comparing arr[${i}] (${values[i]}) == ${target}: match.`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
        [i],
      );
      tb.emit(
        state,
        'found',
        'found',
        `Found ${target} at index ${i} after ${state.comparisons} comparison(s).`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
        [i],
      );
      return tb.build(state);
    }

    tb.emit(
      state,
      'compare',
      'compare',
      `Comparing arr[${i}] (${values[i]}) == ${target}: not a match.`,
      { comparisons: state.comparisons, swaps: 0, writes: 0 },
      [i],
    );
    state.eliminated.push(i);
  }

  state.checking = undefined;
  tb.emit(
    state,
    'notFound',
    'notFound',
    `${target} was not found after checking all ${state.comparisons} element(s).`,
    { comparisons: state.comparisons, swaps: 0, writes: 0 },
  );
  return tb.build(state);
}
