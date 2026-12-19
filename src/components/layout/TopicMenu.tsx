import { ChevronDown } from 'lucide-react';
import { TOPIC_CATEGORIES, TOPICS } from '../../data/topics';
import { getEventOrigin } from '../../hooks/useParticles';
import type { TransitionOrigin } from '../../hooks/useParticles';
import type { TopicId } from '../../types/topics';
import { Popover } from './Popover';
import styles from './TopicMenu.module.css';

interface TopicMenuProps {
  currentTopicId: TopicId;
  currentLabel: string;
  onSelect: (topicId: TopicId, origin: TransitionOrigin) => void;
}

export function TopicMenu({ currentTopicId, currentLabel, onSelect }: TopicMenuProps) {
  return (
    <Popover
      label="Switch topic"
      align="start"
      trigger={(props) => (
        <button type="button" className={styles.trigger} {...props}>
          <span className={styles.triggerLabel}>{currentLabel}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <div className={styles.list}>
          {TOPIC_CATEGORIES.map((category) => (
            <div key={category}>
              <p className={styles.groupLabel}>{category}</p>
              <ul className={styles.items}>
                {TOPICS.filter((t) => t.category === category).map((topic) => {
                  const isCurrent = topic.id === currentTopicId;
                  return (
                    <li key={topic.id} data-topic={topic.id}>
                      <button
                        type="button"
                        className={isCurrent ? `${styles.item} ${styles.current}` : styles.item}
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={(e) => {
                          const origin = getEventOrigin(e);
                          close();
                          if (!isCurrent) onSelect(topic.id, origin);
                        }}
                      >
                        <span>{topic.name}</span>
                        <span className={styles.swatch} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Popover>
  );
}
