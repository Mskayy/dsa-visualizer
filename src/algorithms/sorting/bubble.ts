import { bubbleSortProgram } from '../../data/cpp/sorting';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { SortState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceBubbleSort(input: readonly number[]): Trace<SortState> {
  const arr = input.slice();
  const ids = makeIdsForLength(arr.length);
  const n = arr.length;
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let writes = 0;

  const snap = (
    overrides?: Partial<SortState>,
  ): SortState => ({
    values: arr.slice(),
    ids: ids.slice(),
    roles: {},
    sorted: sorted.slice(),
    pointers: [],
    ...overrides,
  });

  const metrics = () => ({ comparisons, swaps, writes });
  const tb = new TraceBuilder<SortState>(bubbleSortProgram, 'bubbleSort');

  tb.emit(snap(), 'fn', 'info', `Ready: Bubble Sort on ${n} element(s).`, metrics());

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    tb.emit(
      snap({ range: [0, n - i - 1] }),
      'outer',
      'info',
      `Pass ${i + 1}: bubbling the largest value in indices 0..${n - i - 1} to index ${n - i - 1}.`,
      metrics(),
    );
    tb.emit(
      snap({ range: [0, n - i - 1] }),
      'flag',
      'info',
      'Reset swapped = false for this pass.',
      metrics(),
    );

    for (let j = 0; j < n - i - 1; j++) {
      tb.emit(
        snap({
          range: [0, n - i - 1],
          roles: { [j]: 'compare', [j + 1]: 'compare' },
          pointers: [
            { label: 'j', index: j, tone: 'accent2' },
            { label: 'j+1', index: j + 1, tone: 'accent2' },
          ],
        }),
        'inner',
        'info',
        `Inspecting adjacent pair at indices ${j} and ${j + 1}.`,
        metrics(),
        [j, j + 1],
      );

      comparisons += 1;
      if (arr[j] > arr[j + 1]) {
        tb.emit(
          snap({
            range: [0, n - i - 1],
            roles: { [j]: 'compare', [j + 1]: 'compare' },
            pointers: [
              { label: 'j', index: j, tone: 'accent2' },
              { label: 'j+1', index: j + 1, tone: 'accent2' },
            ],
          }),
          'compare',
          'compare',
          `Comparing ${arr[j]} and ${arr[j + 1]}. Since ${arr[j]} > ${arr[j + 1]}, they need to be swapped.`,
          metrics(),
          [j, j + 1],
        );

        const tmpV = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmpV;
        const tmpId = ids[j];
        ids[j] = ids[j + 1];
        ids[j + 1] = tmpId;
        swaps += 1;
        writes += 2;
        swapped = true;

        tb.emit(
          snap({
            range: [0, n - i - 1],
            roles: { [j]: 'swap', [j + 1]: 'swap' },
            pointers: [
              { label: 'j', index: j, tone: 'accent' },
              { label: 'j+1', index: j + 1, tone: 'accent' },
            ],
          }),
          'swap',
          'swap',
          `Swapped: ${arr[j]} now comes before ${arr[j + 1]}.`,
          metrics(),
          [j, j + 1],
        );
      } else {
        tb.emit(
          snap({
            range: [0, n - i - 1],
            roles: { [j]: 'compare', [j + 1]: 'compare' },
            pointers: [
              { label: 'j', index: j, tone: 'accent2' },
              { label: 'j+1', index: j + 1, tone: 'accent2' },
            ],
          }),
          'compare',
          'compare',
          `Comparing ${arr[j]} and ${arr[j + 1]}. ${arr[j]} <= ${arr[j + 1]}, already in order.`,
          metrics(),
          [j, j + 1],
        );
      }
    }

    sorted.push(n - 1 - i);
    if (!swapped) {
      for (let k = 0; k < n; k++) {
        if (!sorted.includes(k)) sorted.push(k);
      }
      tb.emit(
        snap(),
        'early',
        'done',
        'No swaps in this pass, so the array is sorted. Stopping early.',
        metrics(),
      );
      const finalState = snap({ sorted: Array.from({ length: n }, (_, k) => k) });
      tb.emit(finalState, 'done', 'done', 'Bubble Sort complete.', metrics());
      return tb.build(finalState);
    }

    tb.emit(
      snap(),
      'early',
      'info',
      `${arr[n - 1 - i]} is now in its final position at index ${n - 1 - i}.`,
      metrics(),
      [n - 1 - i],
    );
  }

  const finalState = snap({ sorted: Array.from({ length: n }, (_, k) => k) });
  tb.emit(finalState, 'done', 'done', 'Bubble Sort complete. Every element is in order.', metrics());
  return tb.build(finalState);
}
