import type { CodeProgram } from '../lib/cpp';

export type EventKind =
  | 'info'
  | 'compare'
  | 'swap'
  | 'write'
  | 'visit'
  | 'found'
  | 'notFound'
  | 'error'
  | 'success'
  | 'done';

export interface Metrics {
  comparisons: number;
  swaps: number;
  writes: number;
}

export interface ExecutionEvent<S> {
  state: S;
  line: number;
  description: string;
  kind: EventKind;
  metrics?: Metrics;
  focus?: Array<number | string>;
}

export interface Trace<S> {
  program: CodeProgram;
  events: ExecutionEvent<S>[];
  final: S;
  title: string;
}

export type ExecutionStatus = 'idle' | 'ready' | 'playing' | 'paused' | 'done';

export type Speed = 'slow' | 'medium' | 'fast';

export const SPEED_MS: Record<Speed, number> = {
  slow: 1000,
  medium: 520,
  fast: 170,
};
