import { insertionSortProgram } from '../../data/cpp/sorting';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { SortState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceInsertionSort(input: readonly number[]): Trace<SortState> {
  const arr = input.slice();
  const ids = makeIdsForLength(arr.length);
  const n = arr.length;
  let comparisons = 0;
  let writes = 0;

  const sortedPrefix = (endExclusive: number) =>
    Array.from({ length: Math.min(endExclusive, n) }, (_, k) => k);

  const snap = (overrides?: Partial<SortState>): SortState => ({
    values: arr.slice(),
    ids: ids.slice(),
    roles: {},
    sorted: [],
    pointers: [],
    ...overrides,
  });

  const metrics = () => ({ comparisons, swaps: 0, writes });
  const tb = new TraceBuilder<SortState>(insertionSortProgram, 'insertionSort');

  tb.emit(
    snap({ sorted: n > 0 ? [0] : [] }),
    'fn',
    'info',
    `Ready: Insertion Sort on ${n} element(s). Index 0 starts as the sorted prefix.`,
    metrics(),
  );

  for (let i = 1; i < n; i++) {
    const key = arr[i];
    const keyId = ids[i];

    tb.emit(
      snap({
        sorted: sortedPrefix(i),
        range: [0, i],
        pointers: [{ label: 'i', index: i, tone: 'accent' }],
      }),
      'outer',
      'info',
      `Inserting arr[${i}] (${key}) into the sorted prefix 0..${i - 1}.`,
      metrics(),
      [i],
    );

    tb.emit(
      snap({
        sorted: sortedPrefix(i),
        range: [0, i],
        hole: i,
        floating: { value: key, index: i, id: keyId },
        roles: { [i]: 'key' },
        pointers: [{ label: 'key', index: i, tone: 'accent' }],
      }),
      'key',
      'visit',
      `Lifted key = ${key} out of index ${i}.`,
      metrics(),
      [i],
    );

    let j = i - 1;
    let hole = i;

    tb.emit(
      snap({
        sorted: sortedPrefix(i),
        range: [0, i],
        hole,
        floating: { value: key, index: hole, id: keyId },
        roles: { [hole]: 'key' },
        pointers: [
          { label: 'j', index: j, tone: 'accent2' },
          { label: 'key', index: hole, tone: 'accent' },
        ],
      }),
      'initJ',
      'info',
      `Set j = ${j} to compare sorted elements against key (${key}).`,
      metrics(),
      [j],
    );

    while (j >= 0) {
      comparisons += 1;
      const shouldShift = arr[j] > key;

      tb.emit(
        snap({
          sorted: sortedPrefix(i + 1).filter((k) => k !== hole && k !== j),
          range: [0, i],
          hole,
          floating: { value: key, index: hole, id: keyId },
          roles: { [j]: 'compare', [hole]: 'key' },
          pointers: [
            { label: 'j', index: j, tone: 'accent2' },
            { label: 'key', index: hole, tone: 'accent' },
          ],
        }),
        'compare',
        'compare',
        shouldShift
          ? `arr[${j}] (${arr[j]}) > key (${key}), so shift ${arr[j]} one slot right.`
          : `arr[${j}] (${arr[j]}) <= key (${key}), found where key belongs.`,
        metrics(),
        [j, hole],
      );

      if (!shouldShift) break;

      arr[j + 1] = arr[j];
      ids[j + 1] = ids[j];
      ids[j] = keyId;
      hole = j;
      writes += 1;

      tb.emit(
        snap({
          sorted: sortedPrefix(i + 1).filter((k) => k !== hole && k !== j + 1),
          range: [0, i],
          hole,
          floating: { value: key, index: hole, id: keyId },
          roles: { [j + 1]: 'write', [hole]: 'key' },
          pointers: [{ label: 'key', index: hole, tone: 'accent' }],
        }),
        'shift',
        'write',
        `Shifted ${arr[j + 1]} from index ${j} to ${j + 1}. Hole moved to index ${hole}.`,
        metrics(),
        [j + 1, hole],
      );

      j -= 1;
    }

    arr[j + 1] = key;
    ids[j + 1] = keyId;
    writes += 1;

    tb.emit(
      snap({
        sorted: sortedPrefix(i + 1),
        range: [0, i],
        roles: { [j + 1]: 'write' },
        pointers: [{ label: 'insert', index: j + 1, tone: 'accent' }],
      }),
      'insert',
      'write',
      `Placed key (${key}) into index ${j + 1}. Sorted prefix now covers 0..${i}.`,
      metrics(),
      [j + 1],
    );
  }

  const finalState = snap({ sorted: sortedPrefix(n) });
  tb.emit(finalState, 'done', 'done', 'Insertion Sort complete. Every element is in order.', metrics());
  return tb.build(finalState);
}
