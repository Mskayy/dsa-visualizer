import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { ParticleContext } from '../components/particles/ParticleContext';
import type { ParticleController } from '../components/particles/ParticleContext';
import { getPaletteForTopic } from '../data/topics';
import { setHash } from '../lib/router';
import type { RouteState, TopicId } from '../types/topics';
import { useReducedMotion } from './useReducedMotion';

export interface TransitionOrigin {
  x: number;
  y: number;
}

export function getEventOrigin(e: MouseEvent<HTMLElement>): TransitionOrigin {
  const rect = e.currentTarget.getBoundingClientRect();
  if (e.detail === 0) {
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }
  return { x: e.clientX, y: e.clientY };
}

export function useParticles(): ParticleController {
  return useContext(ParticleContext);
}

export function useTopicTransition(route: RouteState) {
  const particles = useParticles();
  const reducedMotion = useReducedMotion();
  const [leaving, setLeaving] = useState<'none' | 'home' | 'workspace'>('none');

  const appliedPaletteRef = useRef<TopicId | null | undefined>(undefined);
  const originRef = useRef<TransitionOrigin>(
    typeof window !== 'undefined'
      ? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
      : { x: 0, y: 0 },
  );
  const navTimerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  // Apply topic attribute and sync particle palette on direct loads / browser back/forward.
  useEffect(() => {
    const topicId = route.topicId;
    if (topicId) {
      document.documentElement.dataset.topic = topicId;
    } else {
      delete document.documentElement.dataset.topic;
    }
    particles.setMode(topicId ? 'workspace' : 'home');
    particles.setTint(null);

    if (appliedPaletteRef.current === undefined) {
      particles.setPalette(getPaletteForTopic(topicId), { immediate: true });
      appliedPaletteRef.current = topicId;
      return;
    }

    if (appliedPaletteRef.current !== topicId) {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      originRef.current = { x: cx, y: cy };
      particles.shockwave(cx, cy, getPaletteForTopic(topicId));
      appliedPaletteRef.current = topicId;
    }
  }, [route.topicId, particles]);

  // Clear leaving state whenever the active topic actually updates.
  useEffect(() => {
    setLeaving('none');
  }, [route.topicId]);

  const openTopic = useCallback(
    (topicId: TopicId, origin: TransitionOrigin, variant?: string) => {
      if (route.topicId === topicId && !variant) return;
      clearTimer();

      originRef.current = origin;
      appliedPaletteRef.current = topicId;
      particles.setTint(null);
      particles.shockwave(origin.x, origin.y, getPaletteForTopic(topicId));

      const isFromHome = route.topicId === null;
      const delay = reducedMotion ? 120 : isFromHome ? 300 : 200;
      setLeaving(isFromHome ? 'home' : 'workspace');

      navTimerRef.current = window.setTimeout(() => {
        navTimerRef.current = null;
        if (topicId) {
          document.documentElement.dataset.topic = topicId;
        }
        setHash(topicId, variant);
        setLeaving('none');
      }, delay);
    },
    [route.topicId, particles, reducedMotion, clearTimer],
  );

  const goHome = useCallback(
    (origin: TransitionOrigin) => {
      if (route.topicId === null) return;
      clearTimer();

      originRef.current = origin;
      appliedPaletteRef.current = null;
      particles.setTint(null);
      particles.shockwave(origin.x, origin.y, getPaletteForTopic(null));

      const delay = reducedMotion ? 120 : 240;
      setLeaving('workspace');

      navTimerRef.current = window.setTimeout(() => {
        navTimerRef.current = null;
        delete document.documentElement.dataset.topic;
        setHash(null);
        setLeaving('none');
      }, delay);
    },
    [route.topicId, particles, reducedMotion, clearTimer],
  );

  return {
    leaving,
    originRef,
    openTopic,
    goHome,
  };
}
