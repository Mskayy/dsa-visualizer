import type { ParticlePalette, TopicCategory, TopicId, TopicMeta } from '../types/topics';

export const NEUTRAL_PALETTE: ParticlePalette = [
  [154, 164, 184],
  [91, 100, 120],
  [201, 209, 224],
];

export const TOPIC_CATEGORIES: readonly TopicCategory[] = [
  'Foundations',
  'Linear data structures',
  'Non-linear data structures',
];

export const TOPICS: readonly TopicMeta[] = [
  {
    id: 'arrays',
    name: 'Arrays',
    shortName: 'Arrays',
    category: 'Foundations',
    description: 'Index, insert, shift and search cells',
    defaultSubtitle: 'Contiguous fixed array',
    palette: [
      [59, 167, 255],
      [34, 211, 238],
      [30, 91, 255],
    ],
  },
  {
    id: 'searching',
    name: 'Searching',
    shortName: 'Searching',
    category: 'Foundations',
    description: 'Linear scans and binary halving',
    defaultSubtitle: 'Linear search',
    palette: [
      [124, 196, 250],
      [56, 189, 248],
      [186, 230, 253],
    ],
    variants: [
      { id: 'linear', label: 'Linear search' },
      { id: 'binary', label: 'Binary search' },
    ],
  },
  {
    id: 'sorting',
    name: 'Sorting',
    shortName: 'Sorting',
    category: 'Foundations',
    description: 'Five algorithms, compared step by step',
    defaultSubtitle: 'Bubble sort',
    palette: [
      [255, 138, 61],
      [255, 176, 102],
      [232, 89, 12],
    ],
    variants: [
      { id: 'bubble', label: 'Bubble sort' },
      { id: 'selection', label: 'Selection sort' },
      { id: 'insertion', label: 'Insertion sort' },
      { id: 'merge', label: 'Merge sort' },
      { id: 'quick', label: 'Quick sort' },
    ],
  },
  {
    id: 'stack',
    name: 'Stack',
    shortName: 'Stack',
    category: 'Linear data structures',
    description: 'Last-in, first-out array column',
    defaultSubtitle: 'Array-based stack',
    palette: [
      [167, 139, 250],
      [141, 96, 244],
      [196, 181, 253],
    ],
  },
  {
    id: 'queue',
    name: 'Queue',
    shortName: 'Queue',
    category: 'Linear data structures',
    description: 'First-in, first-out linear array',
    defaultSubtitle: 'Array-based linear queue',
    palette: [
      [45, 212, 191],
      [94, 234, 212],
      [20, 184, 166],
    ],
  },
  {
    id: 'circular-queue',
    name: 'Circular Queue',
    shortName: 'Circular queue',
    category: 'Linear data structures',
    description: 'Modulo indexing that wraps around',
    defaultSubtitle: 'Modulo ring buffer',
    palette: [
      [52, 211, 153],
      [16, 185, 129],
      [110, 231, 183],
    ],
  },
  {
    id: 'singly-linked-list',
    name: 'Singly Linked List',
    shortName: 'Singly linked list',
    category: 'Linear data structures',
    description: 'Heap nodes linked forward by next',
    defaultSubtitle: 'One-way pointer chain',
    palette: [
      [244, 114, 182],
      [236, 72, 153],
      [249, 168, 212],
    ],
  },
  {
    id: 'doubly-linked-list',
    name: 'Doubly Linked List',
    shortName: 'Doubly linked list',
    category: 'Linear data structures',
    description: 'Nodes wired with prev and next',
    defaultSubtitle: 'Two-way pointer chain',
    palette: [
      [251, 113, 133],
      [244, 63, 94],
      [253, 164, 175],
    ],
  },
  {
    id: 'trees',
    name: 'Trees & BST',
    shortName: 'Trees & BST',
    category: 'Non-linear data structures',
    description: 'Ordered binary tree insert and delete',
    defaultSubtitle: 'Binary search tree',
    palette: [
      [192, 132, 252],
      [168, 85, 247],
      [216, 180, 254],
    ],
  },
  {
    id: 'graphs',
    name: 'Graphs',
    shortName: 'Graphs',
    category: 'Non-linear data structures',
    description: 'Breadth-first and depth-first traversal',
    defaultSubtitle: 'Adjacency-list graph',
    palette: [
      [251, 191, 36],
      [245, 158, 11],
      [252, 211, 77],
    ],
  },
];

export const TOPICS_BY_ID = new Map<TopicId, TopicMeta>(
  TOPICS.map((topic) => [topic.id, topic]),
);

export function getPaletteForTopic(topicId: TopicId | null): ParticlePalette {
  if (!topicId) return NEUTRAL_PALETTE;
  return TOPICS_BY_ID.get(topicId)?.palette ?? NEUTRAL_PALETTE;
}
