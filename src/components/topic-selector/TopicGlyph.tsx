import type { TopicId } from '../../types/topics';

export function TopicGlyph({ topicId, className }: { topicId: TopicId; className?: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {topicId === 'arrays' ? (
        <>
          <rect x="2" y="10" width="6" height="8" rx="1.5" />
          <rect x="11" y="10" width="6" height="8" rx="1.5" />
          <rect x="20" y="10" width="6" height="8" rx="1.5" />
        </>
      ) : null}

      {topicId === 'searching' ? (
        <>
          <rect x="2" y="11" width="5" height="6" rx="1" />
          <rect x="19" y="11" width="5" height="6" rx="1" />
          <circle cx="13" cy="14" r="5" />
          <line x1="16.5" y1="17.5" x2="20" y2="21" />
        </>
      ) : null}

      {topicId === 'sorting' ? (
        <>
          <line x1="6" y1="22" x2="6" y2="15" />
          <line x1="11.5" y1="22" x2="11.5" y2="11" />
          <line x1="17" y1="22" x2="17" y2="14" />
          <line x1="22.5" y1="22" x2="22.5" y2="6" />
        </>
      ) : null}

      {topicId === 'stack' ? (
        <>
          <rect x="7" y="18" width="14" height="4" rx="1" />
          <rect x="7" y="12" width="14" height="4" rx="1" />
          <rect x="7" y="6" width="14" height="4" rx="1" />
        </>
      ) : null}

      {topicId === 'queue' ? (
        <>
          <line x1="3" y1="9" x2="25" y2="9" />
          <line x1="3" y1="19" x2="25" y2="19" />
          <rect x="5" y="11.5" width="4.5" height="5" rx="0.8" />
          <rect x="11.5" y="11.5" width="4.5" height="5" rx="0.8" />
          <path d="M19 14h5m-2-2 2 2-2 2" />
        </>
      ) : null}

      {topicId === 'circular-queue' ? (
        <>
          <path d="M14 4a10 10 0 0 1 8.66 5" />
          <path d="M23.5 13a10 10 0 0 1-5 9.6" />
          <path d="M14 24a10 10 0 0 1-9.6-7.2" />
          <path d="M4.6 12.2A10 10 0 0 1 11 4.5" />
          <path d="M10 3.2l2.2 1.3L11 6.8" />
        </>
      ) : null}

      {topicId === 'singly-linked-list' ? (
        <>
          <rect x="2.5" y="10" width="8" height="8" rx="1.5" />
          <line x1="10.5" y1="14" x2="17" y2="14" />
          <path d="M14.8 11.8 17 14l-2.2 2.2" />
          <rect x="17.5" y="10" width="8" height="8" rx="1.5" />
        </>
      ) : null}

      {topicId === 'doubly-linked-list' ? (
        <>
          <rect x="2" y="10" width="7.5" height="8" rx="1.5" />
          <line x1="9.5" y1="12.2" x2="18.2" y2="12.2" />
          <path d="M16.5 10.6 18.2 12.2" />
          <line x1="18.5" y1="15.8" x2="9.8" y2="15.8" />
          <path d="M11.5 17.4 9.8 15.8" />
          <rect x="18.5" y="10" width="7.5" height="8" rx="1.5" />
        </>
      ) : null}

      {topicId === 'trees' ? (
        <>
          <circle cx="14" cy="7" r="3" />
          <circle cx="7" cy="20" r="3" />
          <circle cx="21" cy="20" r="3" />
          <line x1="12.4" y1="9.5" x2="8.6" y2="17.5" />
          <line x1="15.6" y1="9.5" x2="19.4" y2="17.5" />
        </>
      ) : null}

      {topicId === 'graphs' ? (
        <>
          <circle cx="6.5" cy="9" r="2.6" />
          <circle cx="21.5" cy="8" r="2.6" />
          <circle cx="8" cy="21" r="2.6" />
          <circle cx="20.5" cy="20.5" r="2.6" />
          <line x1="9" y1="8.8" x2="18.9" y2="8.2" />
          <line x1="7" y1="11.5" x2="7.7" y2="18.4" />
          <line x1="10.4" y1="19.7" x2="19.5" y2="9.8" />
          <line x1="10.6" y1="20.9" x2="17.9" y2="20.6" />
        </>
      ) : null}
    </svg>
  );
}
