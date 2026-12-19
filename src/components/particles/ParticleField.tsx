import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useSettings } from '../../lib/settings';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ParticleContext } from './ParticleContext';
import type { ParticleController } from './ParticleContext';
import { ParticleEngine } from './ParticleEngine';
import styles from './ParticleField.module.css';

export function ParticleProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion();
  const [canvasKey, setCanvasKey] = useState(0);
  const [forceCanvas2D, setForceCanvas2D] = useState(false);

  const mainRef = useRef<HTMLCanvasElement | null>(null);
  const fxRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  useEffect(() => {
    const main = mainRef.current;
    const fx = fxRef.current;
    if (!main || !fx) return;

    const engine = new ParticleEngine(main, fx, {
      forceCanvas2D,
      density: settings.particles,
      reducedMotion,
      onContextLost: () => {
        setForceCanvas2D(true);
        setCanvasKey((k) => k + 1);
      },
    });
    engineRef.current = engine;
    if (settings.particles !== 'off') {
      engine.start();
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Only recreate the engine on renderer fallback remount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasKey, forceCanvas2D]);

  useEffect(() => {
    engineRef.current?.setDensity(settings.particles);
  }, [settings.particles]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const controller = useMemo<ParticleController>(
    () => ({
      shockwave: (x, y, palette) => engineRef.current?.shockwave(x, y, palette),
      setPalette: (palette, options) => engineRef.current?.setPalette(palette, options),
      setTint: (rgb) => engineRef.current?.setTint(rgb),
      setMode: (mode) => engineRef.current?.setMode(mode),
      setDensity: (density) => engineRef.current?.setDensity(density),
      setReducedMotion: (reduced) => engineRef.current?.setReducedMotion(reduced),
    }),
    [],
  );

  return (
    <ParticleContext.Provider value={controller}>
      <div
        className={settings.particles === 'off' ? `${styles.layer} ${styles.hidden}` : styles.layer}
        aria-hidden="true"
      >
        <canvas key={`main-${canvasKey}`} ref={mainRef} className={styles.canvas} />
        <canvas
          key={`fx-${canvasKey}`}
          ref={fxRef}
          data-particle-fx=""
          className={styles.canvas}
        />
      </div>
      {children}
    </ParticleContext.Provider>
  );
}
