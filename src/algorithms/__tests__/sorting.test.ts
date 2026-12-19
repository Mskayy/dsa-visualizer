import { describe, expect, it } from 'vitest';
import { SORT_ALGORITHMS } from '../sorting';
import { randomInts } from '../../lib/random';

describe('sorting algorithms', () => {
  const edgeCases: number[][] = [
    [],
    [7],
    [5, 5, 5, 5],
    [1, 2, 3, 4, 5, 6],
    [9, 7, 5, 3, 1],
    [40, 10, 30, 20, 50],
  ];

  for (const algo of SORT_ALGORITHMS) {
    it(`${algo.id} sorts edge cases and 150 random arrays correctly`, () => {
      const cases = edgeCases.slice();
      for (let i = 0; i < 150; i++) {
        const len = (i % 24) + 1;
        cases.push(randomInts(len, 0, 999));
      }

      for (const input of cases) {
        const trace = algo.run(input);
        const expected = input.slice().sort((a, b) => a - b);

        expect(trace.events.length).toBeGreaterThan(0);
        expect(trace.events[0].state.values).toEqual(input);
        expect(trace.final.values).toEqual(expected);

        const sortedSet = new Set(trace.final.sorted);
        for (let idx = 0; idx < input.length; idx++) {
          expect(sortedSet.has(idx)).toBe(true);
        }

        let prevComp = 0;
        let prevSwap = 0;
        let prevWrite = 0;
        for (const ev of trace.events) {
          expect(ev.line).toBeGreaterThanOrEqual(1);
          expect(ev.line).toBeLessThanOrEqual(trace.program.lines.length);
          if (ev.metrics) {
            expect(ev.metrics.comparisons).toBeGreaterThanOrEqual(prevComp);
            expect(ev.metrics.swaps).toBeGreaterThanOrEqual(prevSwap);
            expect(ev.metrics.writes).toBeGreaterThanOrEqual(prevWrite);
            prevComp = ev.metrics.comparisons;
            prevSwap = ev.metrics.swaps;
            prevWrite = ev.metrics.writes;
          }
        }
      }
    });
  }
});
