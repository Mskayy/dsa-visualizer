import { Settings2 } from 'lucide-react';
import { useSettings } from '../../lib/settings';
import type { MotionPref, ParticleDensity } from '../../lib/settings';
import { Button } from '../controls/Button';
import { Segmented } from '../controls/Segmented';
import { Popover } from './Popover';
import styles from './SettingsMenu.module.css';

const PARTICLE_OPTIONS: ReadonlyArray<{ value: ParticleDensity; label: string }> = [
  { value: 'full', label: 'Full' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'off', label: 'Off' },
];

const MOTION_OPTIONS: ReadonlyArray<{ value: MotionPref; label: string }> = [
  { value: 'system', label: 'Follow system' },
  { value: 'reduce', label: 'Reduce' },
];

export function SettingsMenu() {
  const { settings, setParticles, setMotion } = useSettings();

  return (
    <Popover
      label="Display settings"
      align="end"
      trigger={(props) => (
        <Button compact iconOnly variant="ghost" aria-label="Settings" {...props}>
          <Settings2 size={16} aria-hidden="true" />
        </Button>
      )}
    >
      {() => (
        <div className={styles.body}>
          <div className={styles.group}>
            <span className={styles.title}>Particles</span>
            <Segmented
              label="Particle density"
              value={settings.particles}
              options={PARTICLE_OPTIONS}
              onChange={setParticles}
              compact
            />
          </div>

          <div className={styles.group}>
            <span className={styles.title}>Motion</span>
            <Segmented
              label="Motion preference"
              value={settings.motion}
              options={MOTION_OPTIONS}
              onChange={setMotion}
              compact
            />
          </div>

          <p className={styles.note}>
            Preferences and playback speed are saved locally in this browser.
          </p>
        </div>
      )}
    </Popover>
  );
}
