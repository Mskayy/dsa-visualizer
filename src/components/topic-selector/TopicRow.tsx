import { getEventOrigin, useParticles } from '../../hooks/useParticles';
import type { TransitionOrigin } from '../../hooks/useParticles';
import type { TopicMeta } from '../../types/topics';
import { TopicGlyph } from './TopicGlyph';
import styles from './TopicRow.module.css';

interface TopicRowProps {
  topic: TopicMeta;
  onOpen: (topicId: TopicMeta['id'], origin: TransitionOrigin) => void;
}

export function TopicRow({ topic, onOpen }: TopicRowProps) {
  const particles = useParticles();

  return (
    <li data-topic={topic.id}>
      <button
        type="button"
        className={styles.row}
        onClick={(e) => onOpen(topic.id, getEventOrigin(e))}
        onPointerEnter={() => particles.setTint(topic.palette[0])}
        onPointerLeave={() => particles.setTint(null)}
        onFocus={() => particles.setTint(topic.palette[0])}
        onBlur={() => particles.setTint(null)}
      >
        <TopicGlyph topicId={topic.id} className={styles.glyph} />
        <span className={styles.text}>
          <span className={styles.name}>{topic.name}</span>
          <span className={styles.desc}>{topic.description}</span>
        </span>
        <span className={styles.swatch} aria-hidden="true" />
      </button>
    </li>
  );
}
