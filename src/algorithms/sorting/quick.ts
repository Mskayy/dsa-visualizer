import { quickSortProgram } from '../../data/cpp/sorting';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { BarRole, SortState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceQuickSort(input: readonly number[]): Trace<SortState> {
  const arr = input.slice();
  const ids = makeIdsForLength(arr.length);
  const n = arr.length;
  const sortedSet = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let writes = 0;
  const callStack: string[] = [];

  const metrics = () => ({ comparisons, swaps, writes });
  const tb = new TraceBuilder<SortState>(quickSortProgram, 'quickSort');

  const baseRoles = (low: number, high: number, ltEnd?: number): Record<number, BarRole> => {
    const roles: Record<number, BarRole> = {};
    for (let idx = 0; idx < n; idx++) {
      if (sortedSet.has(idx)) {
        roles[idx] = 'sorted';
      } else if (idx < low || idx > high) {
        roles[idx] = 'dim';
      } else if (ltEnd !== undefined && idx >= low && idx <= ltEnd) {
        roles[idx] = 'ltPivot';
      }
    }
    return roles;
  };

  const snap = (overrides?: Partial<SortState>): SortState => ({
    values: arr.slice(),
    ids: ids.slice(),
    roles: {},
    sorted: Array.from(sortedSet),
    pointers: [],
    callStack: callStack.slice(),
    ...overrides,
  });

  tb.emit(snap(), 'quick', 'info', `Ready: Quick Sort (Lomuto partition) on ${n} element(s).`, metrics());

  function doSwap(a: number, b: number) {
    const tv = arr[a];
    arr[a] = arr[b];
    arr[b] = tv;
    const tid = ids[a];
    ids[a] = ids[b];
    ids[b] = tid;
    swaps += 1;
    writes += 2;
  }

  function partition(low: number, high: number): number {
    callStack.push(`partition(${low}, ${high})`);
    const pivot = arr[high];

    tb.emit(
      snap({
        range: [low, high],
        roles: { ...baseRoles(low, high), [high]: 'pivot' },
        pointers: [{ label: 'pivot', index: high, tone: 'accent' }],
      }),
      'pivot',
      'info',
      `Selected pivot = arr[${high}] (${pivot}) for slice [${low}..${high}].`,
      metrics(),
      [high],
    );

    let i = low - 1;
    tb.emit(
      snap({
        range: [low, high],
        roles: { ...baseRoles(low, high), [high]: 'pivot' },
        pointers: [{ label: 'pivot', index: high, tone: 'accent' }],
      }),
      'initI',
      'info',
      `Set i = ${i} (marks the end of elements smaller than pivot).`,
      metrics(),
    );

    for (let j = low; j < high; j++) {
      tb.emit(
        snap({
          range: [low, high],
          roles: { ...baseRoles(low, high, i), [high]: 'pivot', [j]: 'compare' },
          pointers: [
            ...(i >= low ? [{ label: 'i', index: i, tone: 'accent2' as const }] : []),
            { label: 'j', index: j, tone: 'accent2' },
            { label: 'pivot', index: high, tone: 'accent' },
          ],
        }),
        'loop',
        'info',
        `Scanning index j = ${j} (value ${arr[j]}).`,
        metrics(),
        [j],
      );

      comparisons += 1;
      if (arr[j] < pivot) {
        tb.emit(
          snap({
            range: [low, high],
            roles: { ...baseRoles(low, high, i), [high]: 'pivot', [j]: 'compare' },
            pointers: [
              ...(i >= low ? [{ label: 'i', index: i, tone: 'accent2' as const }] : []),
              { label: 'j', index: j, tone: 'accent2' },
              { label: 'pivot', index: high, tone: 'accent' },
            ],
          }),
          'compare',
          'compare',
          `${arr[j]} < pivot (${pivot}): grow the smaller-than-pivot region.`,
          metrics(),
          [j, high],
        );

        i += 1;
        tb.emit(
          snap({
            range: [low, high],
            roles: { ...baseRoles(low, high, i - 1), [high]: 'pivot', [j]: 'compare' },
            pointers: [
              { label: 'i', index: i, tone: 'accent' },
              { label: 'j', index: j, tone: 'accent2' },
              { label: 'pivot', index: high, tone: 'accent' },
            ],
          }),
          'incI',
          'info',
          `Incremented i to ${i}.`,
          metrics(),
          [i],
        );

        doSwap(i, j);
        tb.emit(
          snap({
            range: [low, high],
            roles: { ...baseRoles(low, high, i), [high]: 'pivot', [i]: 'swap', [j]: 'swap' },
            pointers: [
              { label: 'i', index: i, tone: 'accent' },
              { label: 'j', index: j, tone: 'accent2' },
              { label: 'pivot', index: high, tone: 'accent' },
            ],
          }),
          'swap',
          'swap',
          i === j
            ? `Swapping arr[${i}] (${arr[i]}) with itself—it is already in the smaller region.`
            : `Swapped arr[${i}] (${arr[i]}) and arr[${j}] (${arr[j]}).`,
          metrics(),
          [i, j],
        );
      } else {
        tb.emit(
          snap({
            range: [low, high],
            roles: { ...baseRoles(low, high, i), [high]: 'pivot', [j]: 'compare' },
            pointers: [
              ...(i >= low ? [{ label: 'i', index: i, tone: 'accent2' as const }] : []),
              { label: 'j', index: j, tone: 'accent2' },
              { label: 'pivot', index: high, tone: 'accent' },
            ],
          }),
          'compare',
          'compare',
          `${arr[j]} >= pivot (${pivot}): stays on the right side.`,
          metrics(),
          [j, high],
        );
      }
    }

    const p = i + 1;
    doSwap(p, high);
    sortedSet.add(p);

    tb.emit(
      snap({
        range: [low, high],
        roles: { ...baseRoles(low, high), [p]: 'swap', [high]: 'swap' },
        pointers: [{ label: 'p', index: p, tone: 'success' }],
      }),
      'placePivot',
      'swap',
      `Placed pivot ${arr[p]} at its final index ${p}.`,
      metrics(),
      [p, high],
    );

    tb.emit(
      snap({
        range: [low, high],
        roles: baseRoles(low, high),
        pointers: [{ label: 'p', index: p, tone: 'success' }],
      }),
      'return',
      'info',
      `Partition returning pivot index ${p}.`,
      metrics(),
      [p],
    );

    callStack.pop();
    return p;
  }

  function sort(low: number, high: number) {
    callStack.push(`quickSort(${low}, ${high})`);

    if (low < high) {
      tb.emit(
        snap({ range: [low, high], roles: baseRoles(low, high) }),
        'base',
        'info',
        `Sorting slice [${low}..${high}] (more than 1 element).`,
        metrics(),
      );

      tb.emit(
        snap({ range: [low, high], roles: baseRoles(low, high) }),
        'callPartition',
        'info',
        `Calling partition(${low}, ${high}).`,
        metrics(),
      );
      const p = partition(low, high);

      tb.emit(
        snap({ range: [low, p - 1], roles: baseRoles(low, p - 1) }),
        'left',
        'info',
        `Recursing on left slice [${low}..${p - 1}].`,
        metrics(),
      );
      sort(low, p - 1);

      tb.emit(
        snap({ range: [p + 1, high], roles: baseRoles(p + 1, high) }),
        'right',
        'info',
        `Recursing on right slice [${p + 1}..${high}].`,
        metrics(),
      );
      sort(p + 1, high);
    } else {
      if (low === high && low >= 0 && low < n) {
        sortedSet.add(low);
      }
      tb.emit(
        snap({ roles: baseRoles(low, high) }),
        'base',
        'info',
        low === high && low >= 0 && low < n
          ? `Single element at index ${low} (${arr[low]}) is already sorted.`
          : `Empty slice [${low}..${high}], returning.`,
        metrics(),
      );
    }

    callStack.pop();
  }

  if (n > 0) {
    sort(0, n - 1);
  }

  for (let k = 0; k < n; k++) sortedSet.add(k);
  const finalState = snap({ callStack: [], sorted: Array.from({ length: n }, (_, k) => k) });
  tb.emit(finalState, 'done', 'done', 'Quick Sort complete. Every element is in order.', metrics());
  return tb.build(finalState);
}
