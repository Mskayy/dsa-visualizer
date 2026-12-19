import type { CodeProgram } from '../lib/cpp';
import type { EventKind, ExecutionEvent, Metrics, Trace } from '../types/execution';

function cloneState<S>(state: S): S {
  if (typeof structuredClone === 'function') {
    return structuredClone(state);
  }
  return JSON.parse(JSON.stringify(state)) as S;
}

export class TraceBuilder<S> {
  private readonly program: CodeProgram;
  private readonly title: string;
  private readonly events: ExecutionEvent<S>[] = [];

  constructor(program: CodeProgram, title: string) {
    this.program = program;
    this.title = title;
  }

  emit(
    state: S,
    mark: string,
    kind: EventKind,
    description: string,
    metrics?: Metrics,
    focus?: Array<number | string>,
  ): void {
    const line = this.program.line(mark);
    this.events.push({
      state: cloneState(state),
      line,
      description,
      kind,
      metrics: metrics ? { ...metrics } : undefined,
      focus: focus ? focus.slice() : undefined,
    });
  }

  build(finalState: S): Trace<S> {
    return {
      program: this.program,
      events: this.events,
      final: cloneState(finalState),
      title: this.title,
    };
  }
}
