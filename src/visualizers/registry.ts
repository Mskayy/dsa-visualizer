import { lazy } from 'react';
import type { ComponentType } from 'react';
import type { TopicId } from '../types/topics';

export interface VisualizerProps {
  variant: string | null;
}

const REGISTRY: Record<TopicId, React.LazyExoticComponent<ComponentType<VisualizerProps>>> = {
  arrays: lazy(() => import('../visualizers/arrays/ArraysVisualizer')),
  searching: lazy(() => import('../visualizers/searching/SearchingVisualizer')),
  sorting: lazy(() => import('../visualizers/sorting/SortingVisualizer')),
  stack: lazy(() => import('../visualizers/stack/StackVisualizer')),
  queue: lazy(() => import('../visualizers/queue/QueueVisualizer')),
  'circular-queue': lazy(() => import('../visualizers/circular-queue/CircularQueueVisualizer')),
  'singly-linked-list': lazy(
    () => import('../visualizers/singly-linked-list/SinglyLinkedListVisualizer'),
  ),
  'doubly-linked-list': lazy(
    () => import('../visualizers/doubly-linked-list/DoublyLinkedListVisualizer'),
  ),
  trees: lazy(() => import('../visualizers/trees/TreeVisualizer')),
  graphs: lazy(() => import('../visualizers/graphs/GraphVisualizer')),
};

export function getVisualizerComponent(topicId: TopicId): ComponentType<VisualizerProps> {
  return REGISTRY[topicId];
}
