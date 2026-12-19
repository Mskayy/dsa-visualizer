import { TOPICS_BY_ID } from '../data/topics';
import type { RouteState, TopicId } from '../types/topics';

export function parseHashRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  if (!cleaned) {
    return { topicId: null, variant: null, unknownTopic: null };
  }

  const [rawTopic, rawVariant] = cleaned.split('/');
  const topic = TOPICS_BY_ID.get(rawTopic as TopicId);
  if (!topic) {
    return { topicId: null, variant: null, unknownTopic: rawTopic };
  }

  let variant: string | null = null;
  if (topic.variants && topic.variants.length > 0) {
    const matched = topic.variants.find((v) => v.id === rawVariant);
    variant = matched ? matched.id : topic.variants[0].id;
  }

  return { topicId: topic.id, variant, unknownTopic: null };
}

export function buildTopicHash(topicId: TopicId | null, variant?: string | null): string {
  if (!topicId) return '#/';
  if (variant) return `#/${topicId}/${variant}`;
  return `#/${topicId}`;
}

export function setHash(topicId: TopicId | null, variant?: string | null): void {
  const target = buildTopicHash(topicId, variant);
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function replaceVariant(topicId: TopicId, variant: string): void {
  const target = buildTopicHash(topicId, variant);
  if (window.location.hash !== target) {
    window.history.replaceState(null, '', target);
  }
}
