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
  origin: _origin,
  leaving,
  onBack,
  onSelectTopic,
}: WorkspaceProps) {
  const reducedMotion = useReducedMotion();
  const Visualizer = useMemo(() => getVisualizerComponent(topic.id), [topic.id]);

  return (
    <WorkspaceProvider key={topic.id} initialSubtitle={topic.defaultSubtitle}>
      <motion.div
        data-topic={topic.id}
        className={styles.workspace}
        style={{ pointerEvents: leaving ? 'none' : undefined }}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{
          duration: reducedMotion ? 0.08 : leaving ? 0.2 : 0.22,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        <AppHeader topic={topic} onBack={onBack} onSelectTopic={onSelectTopic} />
        <main id="main" className={styles.main}>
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
