import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import type { ExecutionStatus, Speed } from '../../types/execution';
import { Button } from './Button';
import { SpeedControl } from './SpeedControl';
import styles from './Transport.module.css';

interface TransportProps {
  status: ExecutionStatus;
  index: number;
  total: number;
  speed: Speed;
  onSpeedChange: (speed: Speed) => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  disabledReason?: string | null;
}

export function Transport({
  status,
  index,
  total,
  speed,
  onSpeedChange,
  onTogglePlay,
  onStepForward,
  onStepBack,
  onReset,
  disabledReason = null,
}: TransportProps) {
  const hasTrace = total > 0;
  const blocked = !hasTrace || Boolean(disabledReason);
  const atStart = !hasTrace || index <= 0;
  const atEnd = !hasTrace || index >= total - 1;
  const isPlaying = status === 'playing';
  const isDone = status === 'done' && hasTrace && total > 1;
  const playLabel = isPlaying ? 'Pause' : isDone ? 'Replay' : 'Play';
  const noTraceTitle = disabledReason ?? (hasTrace ? undefined : 'Run an operation to step through');

  return (
    <div className={styles.bar}>
      <div className={styles.buttons} role="group" aria-label="Execution controls">
        <Button
          compact
          iconOnly
          aria-label="Step back"
          aria-keyshortcuts="ArrowLeft"
          disabled={blocked || atStart}
          title={disabledReason ?? (atStart ? 'At the first step' : 'Step back (Left arrow)')}
          onClick={onStepBack}
        >
          <StepBack size={15} aria-hidden="true" />
        </Button>

        <Button
          variant="primary"
          compact
          disabled={blocked}
          aria-keyshortcuts="Space"
          title={noTraceTitle ?? `${playLabel} (Space)`}
          onClick={onTogglePlay}
        >
          {isPlaying ? (
            <Pause size={15} aria-hidden="true" />
          ) : (
            <Play size={15} aria-hidden="true" />
          )}
          <span>{playLabel}</span>
        </Button>

        <Button
          compact
          iconOnly
          aria-label="Step forward"
          aria-keyshortcuts="ArrowRight"
          disabled={blocked || atEnd}
          title={disabledReason ?? (atEnd ? 'At the final step' : 'Step forward (Right arrow)')}
          onClick={onStepForward}
        >
          <StepForward size={15} aria-hidden="true" />
        </Button>

        <Button
          compact
          iconOnly
          aria-label="Reset execution"
          disabled={!hasTrace}
          title={hasTrace ? 'Jump back to step 1' : 'No active trace to reset'}
          onClick={onReset}
        >
          <RotateCcw size={15} aria-hidden="true" />
        </Button>
      </div>

      <div className={styles.meta}>
        <span className={styles.counter}>
          {hasTrace ? `Step ${index + 1} of ${total}` : 'Ready'}
        </span>
        {isDone ? <span className={styles.doneBadge}>Complete</span> : null}
        <SpeedControl value={speed} onChange={onSpeedChange} />
      </div>
    </div>
  );
}
