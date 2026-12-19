export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export type ParseListResult =
  | { ok: true; values: number[] }
  | { ok: false; error: string };

export interface NumberListOptions {
  min: number;
  max: number;
  minCount: number;
  maxCount: number;
  unique?: boolean;
  uniqueMessage?: string;
}

const INT_RE = /^-?\d+$/;
const TOKEN_SPLIT_RE = /[\s,;]+/;

export function parseNumberList(
  raw: string,
  options: NumberListOptions,
): ParseListResult {
  const cleaned = raw.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!cleaned) {
    return {
      ok: false,
      error: `Enter between ${options.minCount} and ${options.maxCount} values.`,
    };
  }

  const tokens = cleaned.split(TOKEN_SPLIT_RE).filter(Boolean);
  const values: number[] = [];

  for (const token of tokens) {
    if (!INT_RE.test(token)) {
      return { ok: false, error: `"${token}" is not a whole number.` };
    }
    const num = Number(token);
    if (!Number.isSafeInteger(num)) {
      return { ok: false, error: `"${token}" is too large.` };
    }
    if (num < options.min || num > options.max) {
      return {
        ok: false,
        error: `Values must be between ${options.min} and ${options.max}.`,
      };
    }
    values.push(num);
  }

  if (values.length < options.minCount || values.length > options.maxCount) {
    return {
      ok: false,
      error: `Enter between ${options.minCount} and ${options.maxCount} values.`,
    };
  }

  if (options.unique) {
    const seen = new Set<number>();
    for (const v of values) {
      if (seen.has(v)) {
        return {
          ok: false,
          error:
            options.uniqueMessage ??
            `Duplicate value ${v}. Every value must be unique.`,
        };
      }
      seen.add(v);
    }
  }

  return { ok: true, values };
}

export interface IntegerOptions {
  min: number;
  max: number;
  label: string;
}

export function parseInteger(
  raw: string,
  options: IntegerOptions,
): ParseResult<number> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: `Enter a ${options.label.toLowerCase()}.` };
  }
  if (!INT_RE.test(trimmed)) {
    return { ok: false, error: `"${trimmed}" is not a whole number.` };
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num)) {
    return { ok: false, error: `"${trimmed}" is too large.` };
  }
  if (num < options.min || num > options.max) {
    return {
      ok: false,
      error: `${options.label} must be between ${options.min} and ${options.max}.`,
    };
  }
  return { ok: true, value: num };
}

export function isSortedAscending(values: readonly number[]): boolean {
  for (let i = 1; i < values.length; i++) {
    if (values[i] < values[i - 1]) return false;
  }
  return true;
}
