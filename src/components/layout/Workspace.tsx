import { Suspense, useMemo } from 'react';
import { motion } from 'motion/react';
import type { TransitionOrigin } from '../../hooks/useParticles';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { TopicId, TopicMeta } from '../../types/topics';
import { getVisualizerComponent } from '../../visualizers/registry';
import { AppHeader } from './AppHeader';
import { ErrorBoundary } from './ErrorBoundary';
import { WorkspaceProvider } from './WorkspaceContext';
import { WorkspaceSkeleton } from './WorkspaceSkeleton';
import styles from './Workspace.module.css';

interface WorkspaceProps {
  topic: TopicMeta;
  variant: string | null;
  origin: TransitionOrigin;
  leaving: boolean;
  onBack: (origin: TransitionOrigin) => void;
  onSelectTopic: (topicId: TopicId, origin: TransitionOrigin) => void;
}

export function Workspace({
  topic,
  variant,
  origin,
  leaving,
  onBack,
  onSelectTopic,
}: WorkspaceProps) {
  const reducedMotion = useReducedMotion();
  const Visualizer = useMemo(() => getVisualizerComponent(topic.id), [topic.id]);

  const clipRadii = useMemo(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const h = typeof window !== 'undefined' ? window.innerHeight : 900;
    const maxDist = Math.hypot(Math.max(origin.x, w - origin.x), Math.max(origin.y, h - origin.y)) + 40;
    return {
      initial: `circle(0px at ${Math.round(origin.x)}px ${Math.round(origin.y)}px)`,
      animate: `circle(${Math.round(maxDist)}px at ${Math.round(origin.x)}px ${Math.round(origin.y)}px)`,
    };
  }, [origin.x, origin.y]);

  return (
    <WorkspaceProvider key={topic.id} initialSubtitle={topic.defaultSubtitle}>
      <motion.div
        data-topic={topic.id}
        className={styles.workspace}
        style={{ pointerEvents: leaving ? 'none' : undefined }}
        initial={
          reducedMotion
            ? { opacity: 0 }
            : { clipPath: clipRadii.initial, opacity: 0 }
        }
        animate={
          reducedMotion
            ? { opacity: leaving ? 0 : 1 }
            : { clipPath: clipRadii.animate, opacity: leaving ? 0 : 1 }
        }
        transition={
          reducedMotion
            ? { duration: 0.15 }
            : {
                clipPath: { duration: 0.72, ease: [0.16, 1, 0.3, 1] },
                opacity: { duration: leaving ? 0.24 : 0.2, ease: [0.16, 1, 0.3, 1] },
              }
        }
      >
        <AppHeader topic={topic} onBack={onBack} onSelectTopic={onSelectTopic} />
        <main id="main">
          <ErrorBoundary resetKey={topic.id}>
            <Suspense fallback={<WorkspaceSkeleton />}>
              <Visualizer variant={variant} />
            </Suspense>
          </ErrorBoundary>
        </main>
      </motion.div>
    </WorkspaceProvider>
  );
}
