import { selectionSortProgram } from '../../data/cpp/sorting';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { SortState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceSelectionSort(input: readonly number[]): Trace<SortState> {
  const arr = input.slice();
  const ids = makeIdsForLength(arr.length);
  const n = arr.length;
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let writes = 0;

  const snap = (overrides?: Partial<SortState>): SortState => ({
    values: arr.slice(),
    ids: ids.slice(),
    roles: {},
    sorted: sorted.slice(),
    pointers: [],
    ...overrides,
  });

  const metrics = () => ({ comparisons, swaps, writes });
  const tb = new TraceBuilder<SortState>(selectionSortProgram, 'selectionSort');

  tb.emit(snap(), 'fn', 'info', `Ready: Selection Sort on ${n} element(s).`, metrics());

  for (let i = 0; i < n - 1; i++) {
    let minIndex = i;
    tb.emit(
      snap({ range: [i, n - 1], pointers: [{ label: 'i', index: i, tone: 'accent' }] }),
      'outer',
      'info',
      `Pass ${i + 1}: finding the smallest value in indices ${i}..${n - 1}.`,
      metrics(),
    );

    tb.emit(
      snap({
        range: [i, n - 1],
        roles: { [minIndex]: 'min' },
        pointers: [{ label: 'min', index: minIndex, tone: 'accent' }],
      }),
      'initMin',
      'info',
      `Starting with minIndex = ${i} (value ${arr[i]}).`,
      metrics(),
      [i],
    );

    for (let j = i + 1; j < n; j++) {
      tb.emit(
        snap({
          range: [i, n - 1],
          roles: { [minIndex]: 'min', [j]: 'compare' },
          pointers: [
            { label: 'min', index: minIndex, tone: 'accent' },
            { label: 'j', index: j, tone: 'accent2' },
          ],
        }),
        'inner',
        'info',
        `Scanning index j = ${j} (${arr[j]}).`,
        metrics(),
        [j],
      );

      comparisons += 1;
      if (arr[j] < arr[minIndex]) {
        tb.emit(
          snap({
            range: [i, n - 1],
            roles: { [minIndex]: 'min', [j]: 'compare' },
            pointers: [
              { label: 'min', index: minIndex, tone: 'accent' },
              { label: 'j', index: j, tone: 'accent2' },
            ],
          }),
          'compare',
          'compare',
          `Comparing ${arr[j]} < ${arr[minIndex]}: found a smaller value.`,
          metrics(),
          [minIndex, j],
        );

        minIndex = j;
        tb.emit(
          snap({
            range: [i, n - 1],
            roles: { [minIndex]: 'min' },
            pointers: [
              { label: 'i', index: i, tone: 'muted' },
              { label: 'min', index: minIndex, tone: 'accent' },
            ],
          }),
          'newMin',
          'visit',
          `Updated minIndex to ${minIndex} (value ${arr[minIndex]}).`,
          metrics(),
          [minIndex],
        );
      } else {
        tb.emit(
          snap({
            range: [i, n - 1],
            roles: { [minIndex]: 'min', [j]: 'compare' },
            pointers: [
              { label: 'min', index: minIndex, tone: 'accent' },
              { label: 'j', index: j, tone: 'accent2' },
            ],
          }),
          'compare',
          'compare',
          `Comparing ${arr[j]} < ${arr[minIndex]}: keeping current minimum ${arr[minIndex]}.`,
          metrics(),
          [minIndex, j],
        );
      }
    }

    tb.emit(
      snap({
        range: [i, n - 1],
        roles: { [i]: 'compare', [minIndex]: 'min' },
        pointers: [
          { label: 'i', index: i, tone: 'accent' },
          { label: 'min', index: minIndex, tone: 'accent2' },
        ],
      }),
      'check',
      'info',
      minIndex !== i
        ? `Smallest element is at index ${minIndex}, so swap it with index ${i}.`
        : `${arr[i]} is already at index ${i}. No swap needed.`,
      metrics(),
      [i, minIndex],
    );

    if (minIndex !== i) {
      const tmpV = arr[i];
      arr[i] = arr[minIndex];
      arr[minIndex] = tmpV;
      const tmpId = ids[i];
      ids[i] = ids[minIndex];
      ids[minIndex] = tmpId;
      swaps += 1;
      writes += 2;

      tb.emit(
        snap({
          range: [i, n - 1],
          roles: { [i]: 'swap', [minIndex]: 'swap' },
          pointers: [
            { label: 'i', index: i, tone: 'accent' },
            { label: 'min', index: minIndex, tone: 'accent' },
          ],
        }),
        'swap',
        'swap',
        `Swapped ${arr[i]} into index ${i} and ${arr[minIndex]} into index ${minIndex}.`,
        metrics(),
        [i, minIndex],
      );
    }

    sorted.push(i);
  }

  const finalState = snap({ sorted: Array.from({ length: n }, (_, k) => k) });
  tb.emit(finalState, 'done', 'done', 'Selection Sort complete. Every element is in order.', metrics());
  return tb.build(finalState);
}
