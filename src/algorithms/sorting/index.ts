import type { StudyNotes } from '../../components/explanation/StudyPanel';
import {
  bubbleSortProgram,
  insertionSortProgram,
  mergeSortProgram,
  quickSortProgram,
  selectionSortProgram,
} from '../../data/cpp/sorting';
import {
  STUDY_BUBBLE_SORT,
  STUDY_INSERTION_SORT,
  STUDY_MERGE_SORT,
  STUDY_QUICK_SORT,
  STUDY_SELECTION_SORT,
} from '../../data/study';
import type { CodeProgram } from '../../lib/cpp';
import type { Trace } from '../../types/execution';
import type { SortState } from '../../types/structures';
import { traceBubbleSort } from './bubble';
import { traceInsertionSort } from './insertion';
import { traceMergeSort } from './merge';
import { traceQuickSort } from './quick';
import { traceSelectionSort } from './selection';

export type SortAlgoId = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick';

export interface SortAlgoMeta {
  id: SortAlgoId;
  label: string;
  shortLabel: string;
  program: CodeProgram;
  study: StudyNotes;
  complexity: { best: string; avg: string; worst: string; space: string };
  keyMode: 'id' | 'index';
  run: (input: readonly number[]) => Trace<SortState>;
}

export const SORT_ALGORITHMS: ReadonlyArray<SortAlgoMeta> = [
  {
    id: 'bubble',
    label: 'Bubble sort',
    shortLabel: 'Bubble',
    program: bubbleSortProgram,
    study: STUDY_BUBBLE_SORT,
    complexity: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    keyMode: 'id',
    run: traceBubbleSort,
  },
  {
    id: 'selection',
    label: 'Selection sort',
    shortLabel: 'Selection',
    program: selectionSortProgram,
    study: STUDY_SELECTION_SORT,
    complexity: { best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    keyMode: 'id',
    run: traceSelectionSort,
  },
  {
    id: 'insertion',
    label: 'Insertion sort',
    shortLabel: 'Insertion',
    program: insertionSortProgram,
    study: STUDY_INSERTION_SORT,
    complexity: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    keyMode: 'id',
    run: traceInsertionSort,
  },
  {
    id: 'merge',
    label: 'Merge sort',
    shortLabel: 'Merge',
    program: mergeSortProgram,
    study: STUDY_MERGE_SORT,
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
    keyMode: 'index',
    run: traceMergeSort,
  },
  {
    id: 'quick',
    label: 'Quick sort',
    shortLabel: 'Quick',
    program: quickSortProgram,
    study: STUDY_QUICK_SORT,
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
    keyMode: 'id',
    run: traceQuickSort,
  },
];

export const SORT_ALGO_MAP = new Map<SortAlgoId, SortAlgoMeta>(
  SORT_ALGORITHMS.map((algo) => [algo.id, algo]),
);
