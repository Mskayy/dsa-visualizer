export type TopicId =
  | 'arrays'
  | 'searching'
  | 'sorting'
  | 'stack'
  | 'queue'
  | 'circular-queue'
  | 'singly-linked-list'
  | 'doubly-linked-list'
  | 'trees'
  | 'graphs';

export type TopicCategory =
  | 'Foundations'
  | 'Linear data structures'
  | 'Non-linear data structures';

export type RGB = readonly [number, number, number];

export type ParticlePalette = readonly [RGB, RGB, RGB];

export interface TopicMeta {
  id: TopicId;
  name: string;
  shortName: string;
  category: TopicCategory;
  description: string;
  defaultSubtitle: string;
  palette: ParticlePalette;
  variants?: ReadonlyArray<{ id: string; label: string }>;
}

export interface RouteState {
  topicId: TopicId | null;
  variant: string | null;
  unknownTopic: string | null;
}
