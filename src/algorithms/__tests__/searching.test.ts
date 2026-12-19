import { describe, expect, it } from 'vitest';
import { traceBinarySearch } from '../searching/binary';
import { traceLinearSearch } from '../searching/linear';
import { randomInt, randomInts, randomSortedUnique } from '../../lib/random';

describe('searching algorithms', () => {
  it('linear search matches indexOf across random cases', () => {
    for (let i = 0; i < 60; i++) {
      const arr = randomInts(randomInt(1, 16), 0, 20);
      const target = randomInt(0, 25);
      const trace = traceLinearSearch(arr, target);
      const expected = arr.indexOf(target);

      expect(trace.final.found ?? -1).toBe(expected);
      for (const ev of trace.events) {
        expect(ev.line).toBeGreaterThanOrEqual(1);
        expect(ev.line).toBeLessThanOrEqual(trace.program.lines.length);
      }
    }
  });

  it('binary search matches indexOf and stays within comparison bound', () => {
    for (let i = 0; i < 80; i++) {
      const len = randomInt(1, 24);
      const arr = randomSortedUnique(len, 0, 120);
      const target = i % 2 === 0 ? arr[randomInt(0, len - 1)] : randomInt(0, 130);
      const trace = traceBinarySearch(arr, target);
      const expected = arr.indexOf(target);

      expect(trace.final.found ?? -1).toBe(expected);
      expect(trace.final.comparisons).toBeLessThanOrEqual(2 * Math.ceil(Math.log2(len + 1)));
      for (const ev of trace.events) {
        expect(ev.line).toBeGreaterThanOrEqual(1);
        expect(ev.line).toBeLessThanOrEqual(trace.program.lines.length);
      }
    }
  });
});
