import { binarySearchProgram } from '../../data/cpp/searching';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { SearchState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceBinarySearch(values: readonly number[], target: number): Trace<SearchState> {
  const n = values.length;
  const state: SearchState = {
    values: values.slice(),
    ids: makeIdsForLength(n),
    target,
    eliminated: [],
    comparisons: 0,
  };

  const tb = new TraceBuilder<SearchState>(binarySearchProgram, `binarySearch(${target})`);
  tb.emit(state, 'fn', 'info', `Ready: searching sorted array of ${n} element(s) for ${target}.`, {
    comparisons: 0,
    swaps: 0,
    writes: 0,
  });

  let low = 0;
  let high = n - 1;
  state.low = low;
  state.high = high;

  tb.emit(
    state,
    'init',
    'info',
    `Initialized search bounds: low = ${low}, high = ${high}.`,
    { comparisons: 0, swaps: 0, writes: 0 },
  );

  while (low <= high) {
    state.low = low;
    state.high = high;
    state.mid = undefined;
    state.checking = undefined;

    tb.emit(
      state,
      'loop',
      'info',
      `Search window [${low} .. ${high}] is non-empty (low <= high).`,
      { comparisons: state.comparisons, swaps: 0, writes: 0 },
    );

    const mid = low + Math.floor((high - low) / 2);
    state.mid = mid;
    state.checking = mid;

    tb.emit(
      state,
      'mid',
      'visit',
      `Middle index mid = ${mid}, where arr[${mid}] = ${values[mid]}.`,
      { comparisons: state.comparisons, swaps: 0, writes: 0 },
      [mid],
    );

    state.comparisons += 1;
    if (values[mid] === target) {
      tb.emit(
        state,
        'compareEq',
        'compare',
        `Comparing arr[${mid}] (${values[mid]}) == ${target}: match.`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
        [mid],
      );
      state.found = mid;
      tb.emit(
        state,
        'found',
        'found',
        `Found ${target} at index ${mid} in ${state.comparisons} comparison(s).`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
        [mid],
      );
      return tb.build(state);
    }

    tb.emit(
      state,
      'compareEq',
      'compare',
      `arr[${mid}] (${values[mid]}) != ${target}. Checking which half to keep.`,
      { comparisons: state.comparisons, swaps: 0, writes: 0 },
      [mid],
    );

    state.comparisons += 1;
    if (values[mid] < target) {
      tb.emit(
        state,
        'compareLess',
        'compare',
        `${values[mid]} < ${target}, so the target must be in the right half.`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
        [mid],
      );
      for (let i = low; i <= mid; i++) {
        if (!state.eliminated.includes(i)) state.eliminated.push(i);
      }
      low = mid + 1;
      state.low = low;
      tb.emit(
        state,
        'goRight',
        'info',
        `Discarded [${mid} and left]. Moved low to ${low}.`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
      );
    } else {
      tb.emit(
        state,
        'compareLess',
        'compare',
        `${values[mid]} > ${target}, so the target must be in the left half.`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
        [mid],
      );
      for (let i = mid; i <= high; i++) {
        if (!state.eliminated.includes(i)) state.eliminated.push(i);
      }
      high = mid - 1;
      state.high = high;
      tb.emit(
        state,
        'goLeft',
        'info',
        `Discarded [${mid} and right]. Moved high to ${high}.`,
        { comparisons: state.comparisons, swaps: 0, writes: 0 },
      );
    }
  }

  state.low = low;
  state.high = high;
  state.mid = undefined;
  state.checking = undefined;
  tb.emit(
    state,
    'notFound',
    'notFound',
    `Search window closed (low = ${low} > high = ${high}). ${target} is not in the array.`,
    { comparisons: state.comparisons, swaps: 0, writes: 0 },
  );
  return tb.build(state);
}
