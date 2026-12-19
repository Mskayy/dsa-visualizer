import { ArrowLeft, RotateCcw } from 'lucide-react';
import { getEventOrigin } from '../../hooks/useParticles';
import type { TransitionOrigin } from '../../hooks/useParticles';
import type { TopicId, TopicMeta } from '../../types/topics';
import { Button } from '../controls/Button';
import { SettingsMenu } from './SettingsMenu';
import { TopicMenu } from './TopicMenu';
import { useWorkspace } from './WorkspaceContext';
import styles from './AppHeader.module.css';

interface AppHeaderProps {
  topic: TopicMeta;
  onBack: (origin: TransitionOrigin) => void;
  onSelectTopic: (topicId: TopicId, origin: TransitionOrigin) => void;
}

export function AppHeader({ topic, onBack, onSelectTopic }: AppHeaderProps) {
  const { subtitle, triggerReset } = useWorkspace();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.left}>
          <Button
            compact
            variant="ghost"
            aria-label="Back to topics"
            onClick={(e) => onBack(getEventOrigin(e))}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span className={styles.labelText}>Topics</span>
          </Button>

          <span className={styles.divider} aria-hidden="true" />
          <span className={styles.wordmark} translate="no">
            DSA Lab
          </span>

          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <TopicMenu
              currentTopicId={topic.id}
              currentLabel={topic.name}
              onSelect={onSelectTopic}
            />
            {subtitle ? (
              <>
                <span className={styles.slash} aria-hidden="true">
                  /
                </span>
                <span className={styles.subtitle}>{subtitle}</span>
              </>
            ) : null}
          </nav>
        </div>

        <div className={styles.right}>
          <Button
            compact
            onClick={triggerReset}
            aria-label="Reset workspace to original input"
            title="Restore the original input"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span className={styles.labelText}>Reset</span>
          </Button>
          <SettingsMenu />
        </div>
      </div>
    </header>
  );
}
