import { motion } from 'motion/react';
import { ArrowRight, Globe } from 'lucide-react';
import { TOPIC_CATEGORIES, TOPICS } from '../../data/topics';
import { getEventOrigin } from '../../hooks/useParticles';
import type { TransitionOrigin } from '../../hooks/useParticles';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { TopicId } from '../../types/topics';
import { SettingsMenu } from '../layout/SettingsMenu';
import { TopicRow } from './TopicRow';
import styles from './HomePage.module.css';

interface HomePageProps {
  leaving: boolean;
  onOpenTopic: (topicId: TopicId, origin: TransitionOrigin) => void;
}

export function HomePage({ leaving, onOpenTopic }: HomePageProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={styles.page}
      initial={false}
      animate={leaving ? { opacity: 0, scale: reducedMotion ? 1 : 0.985 } : { opacity: 1, scale: 1 }}
      transition={{ duration: reducedMotion ? 0.12 : 0.3, ease: [0.16, 1, 0.3, 1] }}
      style={{ pointerEvents: leaving ? 'none' : undefined }}
    >
      <header className={styles.topBar}>
        <span className={styles.wordmark} translate="no">
          DSA Lab
        </span>
        <SettingsMenu />
      </header>

      <main id="main" className={styles.main}>
        <div className={styles.hero}>
          <h1 className={styles.headline}>Understand DSA. Don’t Just Memorize It.</h1>
          <p className={styles.lead}>
            Explore data structures and algorithms through interactive visualizations and real
            C++ implementations.
          </p>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.cta}
              onClick={(e) => onOpenTopic('arrays', getEventOrigin(e))}
            >
              <span>Start with arrays</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <p className={styles.philosophy}>
            Don’t memorize how an algorithm works. Watch it work.
          </p>
          <p className={styles.note}>Every example is written in C++17.</p>
        </div>

        <div className={styles.catalog} aria-label="Topics">
          {TOPIC_CATEGORIES.map((category) => (
            <section key={category} className={styles.category}>
              <h2 className={styles.categoryHeading}>{category}</h2>
              <ul className={styles.list}>
                {TOPICS.filter((topic) => topic.category === category).map((topic) => (
                  <TopicRow key={topic.id} topic={topic} onOpen={onOpenTopic} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>

      <footer className={styles.footer}>
        <p className={styles.credit}>
          Created by <span translate="no">Mustufa Khan</span>
        </p>
        <div className={styles.footerLinks}>
          <a
            href="https://mskayy-portfolio.pages.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.socialLink}
          >
            <Globe size={16} aria-hidden="true" />
            <span>Portfolio</span>
          </a>
          <a
            href="https://instagram.com/thewayiam_mskayy"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram (@thewayiam_mskayy)"
            className={styles.socialLink}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            <span translate="no">@thewayiam_mskayy</span>
          </a>
        </div>
      </footer>
    </motion.div>
  );
}
