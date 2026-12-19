export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomInts(count: number, min: number, max: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(randomInt(min, max));
  }
  return out;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function uniqueRandomInts(count: number, min: number, max: number): number[] {
  const range = max - min + 1;
  if (count > range) {
    throw new Error(`Cannot pick ${count} unique integers from [${min}, ${max}]`);
  }
  if (range <= count * 4) {
    const pool: number[] = [];
    for (let v = min; v <= max; v++) pool.push(v);
    return shuffle(pool).slice(0, count);
  }
  const picked = new Set<number>();
  while (picked.size < count) {
    picked.add(randomInt(min, max));
  }
  return Array.from(picked);
}

export function randomSortedUnique(count: number, min: number, max: number): number[] {
  return uniqueRandomInts(count, min, max).sort((a, b) => a - b);
}
