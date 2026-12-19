import type { Speed } from '../../types/execution';
import { Segmented } from './Segmented';

const SPEED_OPTIONS: ReadonlyArray<{ value: Speed; label: string }> = [
  { value: 'slow', label: 'Slow' },
  { value: 'medium', label: 'Medium' },
  { value: 'fast', label: 'Fast' },
];

interface SpeedControlProps {
  value: Speed;
  onChange: (speed: Speed) => void;
}

export function SpeedControl({ value, onChange }: SpeedControlProps) {
  return (
    <Segmented
      label="Playback speed"
      value={value}
      options={SPEED_OPTIONS}
      onChange={onChange}
      compact
    />
  );
}
