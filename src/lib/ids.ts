let numericSeq = 1;
let stringSeq = 1;

export function nextNumericId(): number {
  return numericSeq++;
}

export function nextNodeId(prefix = 'n'): string {
  return `${prefix}${stringSeq++}`;
}

export function makeIdsForLength(length: number): number[] {
  const ids: number[] = [];
  for (let i = 0; i < length; i++) {
    ids.push(nextNumericId());
  }
  return ids;
}
