import { createContext } from 'react';
import type { ParticleDensity } from '../../lib/settings';
import type { ParticlePalette, RGB } from '../../types/topics';
import type { ParticleMode } from './ParticleEngine';

export interface ParticleController {
  shockwave: (x: number, y: number, palette: ParticlePalette) => void;
  setPalette: (palette: ParticlePalette, options?: { immediate?: boolean }) => void;
  setTint: (rgb: RGB | null) => void;
  setMode: (mode: ParticleMode) => void;
  setDensity: (density: ParticleDensity) => void;
  setReducedMotion: (reduced: boolean) => void;
}

export const NOOP_PARTICLE_CONTROLLER: ParticleController = {
  shockwave: () => {},
  setPalette: () => {},
  setTint: () => {},
  setMode: () => {},
  setDensity: () => {},
  setReducedMotion: () => {},
};

export const ParticleContext = createContext<ParticleController>(NOOP_PARTICLE_CONTROLLER);
