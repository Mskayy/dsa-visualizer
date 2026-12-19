import { mergeSortProgram } from '../../data/cpp/sorting';
import { makeIdsForLength } from '../../lib/ids';
import type { Trace } from '../../types/execution';
import type { BarRole, SortState } from '../../types/structures';
import { TraceBuilder } from '../trace';

export function traceMergeSort(input: readonly number[]): Trace<SortState> {
  const arr = input.slice();
  const ids = makeIdsForLength(arr.length);
  const n = arr.length;
  let comparisons = 0;
  let writes = 0;
  const callStack: string[] = [];

  const metrics = () => ({ comparisons, swaps: 0, writes });
  const tb = new TraceBuilder<SortState>(mergeSortProgram, 'mergeSort');

  const dimOutside = (left: number, right: number, mid?: number): Record<number, BarRole> => {
    const roles: Record<number, BarRole> = {};
    for (let idx = 0; idx < n; idx++) {
      if (idx < left || idx > right) {
        roles[idx] = 'dim';
      } else if (mid !== undefined) {
        roles[idx] = idx <= mid ? 'left' : 'right';
      }
    }
    return roles;
  };

  const snap = (overrides?: Partial<SortState>): SortState => ({
    values: arr.slice(),
    ids: ids.slice(),
    roles: {},
    sorted: [],
    pointers: [],
    callStack: callStack.slice(),
    ...overrides,
  });

  tb.emit(snap(), 'sort', 'info', `Ready: Merge Sort on ${n} element(s).`, metrics());

  function merge(left: number, mid: number, right: number) {
    callStack.push(`merge(${left}, ${mid}, ${right})`);
    const n1 = mid - left + 1;
    const n2 = right - mid;
    const L = arr.slice(left, mid + 1);
    const R = arr.slice(mid + 1, right + 1);
    const takenL: number[] = [];
    const takenR: number[] = [];

    tb.emit(
      snap({
        range: [left, right],
        roles: dimOutside(left, right, mid),
      }),
      'merge',
      'info',
      `Merging sorted halves [${left}..${mid}] and [${mid + 1}..${right}].`,
      metrics(),
    );

    tb.emit(
      snap({
        range: [left, right],
        roles: dimOutside(left, right, mid),
        buffers: { left: L.slice(), right: R.slice(), i: 0, j: 0, takenL: [], takenR: [] },
      }),
      'copyL',
      'info',
      `Copied left half into buffer L = [${L.join(', ')}].`,
      metrics(),
    );

    tb.emit(
      snap({
        range: [left, right],
        roles: dimOutside(left, right, mid),
        buffers: { left: L.slice(), right: R.slice(), i: 0, j: 0, takenL: [], takenR: [] },
      }),
      'copyR',
      'info',
      `Copied right half into buffer R = [${R.join(', ')}].`,
      metrics(),
    );

    let i = 0;
    let j = 0;
    let k = left;

    tb.emit(
      snap({
        range: [left, right],
        roles: dimOutside(left, right, mid),
        buffers: { left: L.slice(), right: R.slice(), i, j, takenL: [], takenR: [] },
        pointers: [{ label: 'k', index: k, tone: 'accent' }],
      }),
      'initIdx',
      'info',
      `Set buffer pointers i = 0, j = 0 and write index k = ${left}.`,
      metrics(),
    );

    while (i < n1 && j < n2) {
      tb.emit(
        snap({
          range: [left, right],
          roles: dimOutside(left, right, mid),
          buffers: {
            left: L.slice(),
            right: R.slice(),
            i,
            j,
            takenL: takenL.slice(),
            takenR: takenR.slice(),
          },
          pointers: [{ label: 'k', index: k, tone: 'accent' }],
        }),
        'while',
        'info',
        `Both buffers have values remaining (L[${i}] = ${L[i]}, R[${j}] = ${R[j]}).`,
        metrics(),
      );

      comparisons += 1;
      if (L[i] <= R[j]) {
        tb.emit(
          snap({
            range: [left, right],
            roles: { ...dimOutside(left, right, mid), [k]: 'compare' },
            buffers: {
              left: L.slice(),
              right: R.slice(),
              i,
              j,
              takenL: takenL.slice(),
              takenR: takenR.slice(),
            },
            pointers: [{ label: 'k', index: k, tone: 'accent2' }],
          }),
          'compare',
          'compare',
          `Comparing L[${i}] (${L[i]}) <= R[${j}] (${R[j]}): take from L.`,
          metrics(),
          [k],
        );

        arr[k] = L[i];
        takenL.push(i);
        writes += 1;

        tb.emit(
          snap({
            range: [left, right],
            roles: { ...dimOutside(left, right, mid), [k]: 'write' },
            buffers: {
              left: L.slice(),
              right: R.slice(),
              i,
              j,
              takenL: takenL.slice(),
              takenR: takenR.slice(),
            },
            pointers: [{ label: 'k', index: k, tone: 'accent' }],
          }),
          'takeL',
          'write',
          `Wrote L[${i}] (${L[i]}) to arr[${k}].`,
          metrics(),
          [k],
        );
        i += 1;
      } else {
        tb.emit(
          snap({
            range: [left, right],
            roles: { ...dimOutside(left, right, mid), [k]: 'compare' },
            buffers: {
              left: L.slice(),
              right: R.slice(),
              i,
              j,
              takenL: takenL.slice(),
              takenR: takenR.slice(),
            },
            pointers: [{ label: 'k', index: k, tone: 'accent2' }],
          }),
          'compare',
          'compare',
          `Comparing L[${i}] (${L[i]}) > R[${j}] (${R[j]}): take from R.`,
          metrics(),
          [k],
        );

        arr[k] = R[j];
        takenR.push(j);
        writes += 1;

        tb.emit(
          snap({
            range: [left, right],
            roles: { ...dimOutside(left, right, mid), [k]: 'write' },
            buffers: {
              left: L.slice(),
              right: R.slice(),
              i,
              j,
              takenL: takenL.slice(),
              takenR: takenR.slice(),
            },
            pointers: [{ label: 'k', index: k, tone: 'accent' }],
          }),
          'takeR',
          'write',
          `Wrote R[${j}] (${R[j]}) to arr[${k}].`,
          metrics(),
          [k],
        );
        j += 1;
      }
      k += 1;
    }

    while (i < n1) {
      arr[k] = L[i];
      takenL.push(i);
      writes += 1;
      tb.emit(
        snap({
          range: [left, right],
          roles: { ...dimOutside(left, right, mid), [k]: 'write' },
          buffers: {
            left: L.slice(),
            right: R.slice(),
            i,
            j,
            takenL: takenL.slice(),
            takenR: takenR.slice(),
          },
          pointers: [{ label: 'k', index: k, tone: 'accent' }],
        }),
        'restL',
        'write',
        `Copying leftover L[${i}] (${L[i]}) to arr[${k}].`,
        metrics(),
        [k],
      );
      i += 1;
      k += 1;
    }

    while (j < n2) {
      arr[k] = R[j];
      takenR.push(j);
      writes += 1;
      tb.emit(
        snap({
          range: [left, right],
          roles: { ...dimOutside(left, right, mid), [k]: 'write' },
          buffers: {
            left: L.slice(),
            right: R.slice(),
            i,
            j,
            takenL: takenL.slice(),
            takenR: takenR.slice(),
          },
          pointers: [{ label: 'k', index: k, tone: 'accent' }],
        }),
        'restR',
        'write',
        `Copying leftover R[${j}] (${R[j]}) to arr[${k}].`,
        metrics(),
        [k],
      );
      j += 1;
      k += 1;
    }

    callStack.pop();
  }

  function sort(left: number, right: number) {
    callStack.push(`mergeSort(${left}, ${right})`);

    if (left >= right) {
      tb.emit(
        snap({ range: left <= right ? [left, right] : undefined, roles: dimOutside(left, right) }),
        'base',
        'info',
        left === right
          ? `Base case: slice [${left}..${right}] has one element (${arr[left]}).`
          : `Base case: empty slice [${left}..${right}].`,
        metrics(),
      );
      callStack.pop();
      return;
    }

    const mid = left + Math.floor((right - left) / 2);
    tb.emit(
      snap({ range: [left, right], roles: dimOutside(left, right, mid) }),
      'mid',
      'info',
      `Splitting [${left}..${right}] at mid = ${mid}.`,
      metrics(),
    );

    tb.emit(
      snap({ range: [left, mid], roles: dimOutside(left, mid) }),
      'leftCall',
      'info',
      `Recursing on left half [${left}..${mid}].`,
      metrics(),
    );
    sort(left, mid);

    tb.emit(
      snap({ range: [mid + 1, right], roles: dimOutside(mid + 1, right) }),
      'rightCall',
      'info',
      `Recursing on right half [${mid + 1}..${right}].`,
      metrics(),
    );
    sort(mid + 1, right);

    tb.emit(
      snap({ range: [left, right], roles: dimOutside(left, right, mid) }),
      'mergeCall',
      'info',
      `Calling merge(${left}, ${mid}, ${right}).`,
      metrics(),
    );
    merge(left, mid, right);

    callStack.pop();
  }

  if (n > 0) {
    sort(0, n - 1);
  }

  const finalState = snap({ sorted: Array.from({ length: n }, (_, k) => k), callStack: [] });
  tb.emit(finalState, 'done', 'done', 'Merge Sort complete. Every element is in order.', metrics());
  return tb.build(finalState);
}
