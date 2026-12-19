import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Button } from './components/controls/Button';
import { Workspace } from './components/layout/Workspace';
import workspaceStyles from './components/layout/Workspace.module.css';
import { ParticleProvider } from './components/particles/ParticleField';
import { HomePage } from './components/topic-selector/HomePage';
import { TOPICS_BY_ID } from './data/topics';
import { useTopicTransition } from './hooks/useParticles';
import { parseHashRoute, setHash } from './lib/router';
import { SettingsProvider } from './lib/settings';
import type { RouteState } from './types/topics';

function AppInner() {
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const { leaving, originRef, openTopic, goHome } = useTopicTransition(route);
  const activeTopic = route.topicId ? TOPICS_BY_ID.get(route.topicId) ?? null : null;

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="atmosphere" aria-hidden="true" />

      {route.unknownTopic ? (
        <main id="main" className={`glass-panel ${workspaceStyles.unknown}`}>
          <h1 className={workspaceStyles.unknownTitle}>Topic not found</h1>
          <p className={workspaceStyles.unknownText}>
            There is no visualizer for “{route.unknownTopic}”. Return to the topic list to pick
            a data structure or algorithm.
          </p>
          <Button variant="primary" onClick={() => setHash(null)}>
            Back to topics
          </Button>
        </main>
      ) : activeTopic ? (
        <Workspace
          key={activeTopic.id}
          topic={activeTopic}
          variant={route.variant}
          origin={originRef.current}
          leaving={leaving === 'workspace'}
          onBack={goHome}
          onSelectTopic={(id, origin) => openTopic(id, origin)}
        />
      ) : (
        <HomePage leaving={leaving === 'home'} onOpenTopic={openTopic} />
      )}
    </>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SettingsProvider>
        <ParticleProvider>
          <AppInner />
        </ParticleProvider>
      </SettingsProvider>
    </MotionConfig>
  );
}
