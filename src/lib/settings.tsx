import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Speed } from '../types/execution';

export type ParticleDensity = 'full' | 'subtle' | 'off';
export type MotionPref = 'system' | 'reduce';

export interface AppSettings {
  version: 1;
  particles: ParticleDensity;
  motion: MotionPref;
  speed: Speed;
}

const STORAGE_KEY = 'dsalab:settings:v1';

const DEFAULT_SETTINGS: AppSettings = {
  version: 1,
  particles: 'full',
  motion: 'system',
  speed: 'medium',
};

function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    if (parsed.version !== 1) return DEFAULT_SETTINGS;
    const particles: ParticleDensity =
      parsed.particles === 'full' || parsed.particles === 'subtle' || parsed.particles === 'off'
        ? parsed.particles
        : 'full';
    const motion: MotionPref =
      parsed.motion === 'system' || parsed.motion === 'reduce' ? parsed.motion : 'system';
    const speed: Speed =
      parsed.speed === 'slow' || parsed.speed === 'medium' || parsed.speed === 'fast'
        ? parsed.speed
        : 'medium';
    return { version: 1, particles, motion, speed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SettingsContextValue {
  settings: AppSettings;
  setParticles: (value: ParticleDensity) => void;
  setMotion: (value: MotionPref) => void;
  setSpeed: (value: Speed) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
  }, [settings]);

  useEffect(() => {
    if (settings.motion === 'reduce') {
      document.documentElement.dataset.motion = 'reduce';
    } else {
      delete document.documentElement.dataset.motion;
    }
  }, [settings.motion]);

  const setParticles = useCallback((particles: ParticleDensity) => {
    setSettings((prev) => ({ ...prev, particles }));
  }, []);

  const setMotion = useCallback((motion: MotionPref) => {
    setSettings((prev) => ({ ...prev, motion }));
  }, []);

  const setSpeed = useCallback((speed: Speed) => {
    setSettings((prev) => ({ ...prev, speed }));
  }, []);

  const value = useMemo(
    () => ({ settings, setParticles, setMotion, setSpeed }),
    [settings, setParticles, setMotion, setSpeed],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
