import type { StudyNotes } from '../components/explanation/StudyPanel';

export const STUDY_ARRAYS: StudyNotes = {
  title: 'Arrays',
  whatItIs:
    'An array stores a fixed number of values of the same type side by side in memory. Every element has a zero-based index that lets you jump straight to it.',
  howItWorks: [
    'Access reads arr[i] in one step using the base address plus i multiplied by the element size.',
    'Inserting in the middle shifts elements from right to left to open a slot.',
    'Deleting in the middle shifts elements from left to right to close the gap.',
    'Linear search walks from index 0 until it finds a match or reaches n.',
  ],
  whyUsed:
    'Arrays give instant indexed reads and great CPU cache locality. They are the building block for stacks, queues, heaps, and hash tables.',
  example: 'A leaderboard storing the top 12 scores uses an array so rank 3 is always arr[2].',
  complexity: [
    { label: 'Access / Update', value: 'O(1)' },
    { label: 'Insert / Delete (end)', value: 'O(1)' },
    { label: 'Insert / Delete (middle)', value: 'O(n)' },
    { label: 'Linear search', value: 'O(n)' },
  ],
  space: 'O(capacity)',
  keyOperations: ['access(i)', 'update(i, v)', 'insertAt(i, v)', 'deleteAt(i)', 'search(v)'],
};

export const STUDY_LINEAR_SEARCH: StudyNotes = {
  title: 'Linear search',
  whatItIs:
    'Linear search checks each element in order from index 0 until it finds the target or runs out of elements.',
  howItWorks: [
    'Start a loop index i at 0.',
    'Compare arr[i] with the target value.',
    'If they match, return i right away.',
    'If the loop ends with no match, return -1.',
  ],
  whyUsed:
    'It works on any array—sorted or unsorted—and requires zero extra memory or preprocessing.',
  example: 'Looking for an unread message in a small unsorted inbox checks items one by one.',
  complexity: [
    { label: 'Best case (first slot)', value: 'O(1)' },
    { label: 'Average case', value: 'O(n)' },
    { label: 'Worst case (missing)', value: 'O(n)' },
  ],
  space: 'O(1)',
  keyOperations: ['for i = 0..n-1', 'arr[i] == target'],
};

export const STUDY_BINARY_SEARCH: StudyNotes = {
  title: 'Binary search',
  whatItIs:
    'Binary search finds a target inside a sorted array by repeatedly checking the middle element and discarding half of the remaining range.',
  howItWorks: [
    'Set low = 0 and high = n - 1.',
    'Compute mid = low + (high - low) / 2 to avoid integer overflow.',
    'If arr[mid] equals target, return mid.',
    'If arr[mid] is smaller, move low to mid + 1; otherwise move high to mid - 1.',
  ],
  whyUsed:
    'Cutting the search space in half each step makes lookups drastically faster on large sorted datasets.',
  example: 'Searching a sorted phone book or dictionary opens near the middle and eliminates half each time.',
  complexity: [
    { label: 'Best case (mid hit)', value: 'O(1)' },
    { label: 'Average case', value: 'O(log n)' },
    { label: 'Worst case', value: 'O(log n)' },
  ],
  space: 'O(1)',
  keyOperations: ['low / high bounds', 'mid split', 'sorted precondition'],
};

export const STUDY_BUBBLE_SORT: StudyNotes = {
  title: 'Bubble sort',
  whatItIs:
    'Bubble sort repeatedly compares adjacent elements and swaps them when they are out of order, pushing the largest unsorted value to the right each pass.',
  howItWorks: [
    'Walk j from 0 up to n - i - 2.',
    'If arr[j] > arr[j + 1], swap them and mark swapped = true.',
    'At the end of pass i, index n - 1 - i holds its final value.',
    'If an entire pass makes zero swaps, stop early because the array is sorted.',
  ],
  whyUsed:
    'Its swap rule is easy to trace by hand and the early-exit flag makes nearly sorted arrays finish fast.',
  example: 'A quick classroom demonstration of adjacent swaps and loop invariants.',
  complexity: [
    { label: 'Best case (already sorted)', value: 'O(n)' },
    { label: 'Average case', value: 'O(n²)' },
    { label: 'Worst case (reversed)', value: 'O(n²)' },
  ],
  space: 'O(1)',
  keyOperations: ['adjacent compare', 'swap', 'early-exit flag'],
};

export const STUDY_SELECTION_SORT: StudyNotes = {
  title: 'Selection sort',
  whatItIs:
    'Selection sort divides the array into a sorted left part and an unsorted right part. Each pass selects the smallest unsorted value and swaps it into place.',
  howItWorks: [
    'Assume minIndex = i for the start of the unsorted section.',
    'Scan j from i + 1 to n - 1 to find any smaller element.',
    'If minIndex changed, swap arr[i] with arr[minIndex].',
    'Advance i so the sorted prefix grows by one.',
  ],
  whyUsed:
    'It performs at most n - 1 swaps, which helps when writing to memory is much more expensive than reading.',
  example: 'Sorting heavy physical folders where you scan for the smallest label before moving one folder.',
  complexity: [
    { label: 'Best case', value: 'O(n²)' },
    { label: 'Average case', value: 'O(n²)' },
    { label: 'Worst case', value: 'O(n²)' },
  ],
  space: 'O(1)',
  keyOperations: ['track minIndex', 'single swap per pass'],
};

export const STUDY_INSERTION_SORT: StudyNotes = {
  title: 'Insertion sort',
  whatItIs:
    'Insertion sort builds a sorted prefix one element at a time by lifting the next value (key) and shifting larger sorted elements right until its slot opens.',
  howItWorks: [
    'Pick key = arr[i] from the unsorted part.',
    'Set j = i - 1 and compare arr[j] with key.',
    'Shift arr[j] right into arr[j + 1] while arr[j] > key.',
    'Drop key into the open hole at arr[j + 1].',
  ],
  whyUsed:
    'It is fast on small or almost-sorted arrays and runs completely in place without extra buffers.',
  example: 'Sorting playing cards in your hand by sliding each new card into its right spot.',
  complexity: [
    { label: 'Best case (already sorted)', value: 'O(n)' },
    { label: 'Average case', value: 'O(n²)' },
    { label: 'Worst case (reversed)', value: 'O(n²)' },
  ],
  space: 'O(1)',
  keyOperations: ['lift key', 'shift larger right', 'insert at hole'],
};

export const STUDY_MERGE_SORT: StudyNotes = {
  title: 'Merge sort',
  whatItIs:
    'Merge sort is a divide-and-conquer algorithm that splits the array in half recursively, then merges pairs of sorted halves back together.',
  howItWorks: [
    'Stop when left >= right because a single element is already sorted.',
    'Split at mid and recursively sort the left and right halves.',
    'Copy both halves into temporary arrays L and R.',
    'Repeatedly copy the smaller front element of L or R back into arr[k].',
  ],
  whyUsed:
    'It guarantees O(n log n) time even in the worst case and preserves the relative order of equal items (stable).',
  example: 'Merging two already-sorted database log files into one ordered timeline.',
  complexity: [
    { label: 'Best case', value: 'O(n log n)' },
    { label: 'Average case', value: 'O(n log n)' },
    { label: 'Worst case', value: 'O(n log n)' },
  ],
  space: 'O(n)',
  keyOperations: ['recursive split', 'L / R buffers', 'two-pointer merge'],
};

export const STUDY_QUICK_SORT: StudyNotes = {
  title: 'Quick sort',
  whatItIs:
    'Quick sort picks a pivot element, partitions the range so smaller values sit to its left and larger values to its right, then recurses on each side.',
  howItWorks: [
    'Choose pivot = arr[high] (Lomuto scheme) and set i = low - 1.',
    'Scan j from low to high - 1; whenever arr[j] < pivot, increment i and swap arr[i] with arr[j].',
    'Swap arr[i + 1] with arr[high] so the pivot lands in its final index.',
    'Recursively sort the left slice (low..p-1) and right slice (p+1..high).',
  ],
  whyUsed:
    'In practice it is very fast because it sorts in place with tight memory access and small constant factors.',
  example: 'General-purpose sorting libraries often combine quick sort with insertion sort for small slices.',
  complexity: [
    { label: 'Best case', value: 'O(n log n)' },
    { label: 'Average case', value: 'O(n log n)' },
    { label: 'Worst case (bad pivots)', value: 'O(n²)' },
  ],
  space: 'O(log n)',
  keyOperations: ['Lomuto partition', 'pivot placement', 'recursive slices'],
};

export const STUDY_STACK: StudyNotes = {
  title: 'Stack',
  whatItIs:
    'A stack is a Last-In, First-Out (LIFO) collection. Only the top item can be added, inspected, or removed.',
  howItWorks: [
    'Track the top index in an array, starting at -1 when empty.',
    'Push increments top and writes the new value at stackArr[top].',
    'Pop reads stackArr[top] and decrements top.',
    'Check isFull() before pushing (overflow) and isEmpty() before popping (underflow).',
  ],
  whyUsed:
    'Stacks match nested or reversible work where the most recent action must finish first.',
  example: 'Browser back history, editor undo actions, and C++ function call frames all behave like stacks.',
  complexity: [
    { label: 'Push', value: 'O(1)' },
    { label: 'Pop', value: 'O(1)' },
    { label: 'Peek', value: 'O(1)' },
    { label: 'Display', value: 'O(n)' },
  ],
  space: 'O(MAX)',
  keyOperations: ['push(v)', 'pop()', 'peek()', 'display()'],
};

export const STUDY_QUEUE: StudyNotes = {
  title: 'Queue',
  whatItIs:
    'A queue is a First-In, First-Out (FIFO) collection. New items enter at the rear and leave from the front.',
  howItWorks: [
    'Start with front = -1 and rear = -1 to represent an empty queue.',
    'Enqueue sets front = 0 on the first item, increments rear, and writes at queueArr[rear].',
    'Dequeue reads queueArr[front] and increments front.',
    'When front passes rear, both indices reset to -1.',
  ],
  whyUsed:
    'Queues preserve arrival order so older tasks are served before newer ones.',
  example: 'A shared printer serving documents in the order people clicked Print.',
  complexity: [
    { label: 'Enqueue', value: 'O(1)' },
    { label: 'Dequeue', value: 'O(1)' },
    { label: 'Front / Rear', value: 'O(1)' },
    { label: 'Display', value: 'O(n)' },
  ],
  space: 'O(MAX)',
  keyOperations: ['enqueue(v)', 'dequeue()', 'getFront()', 'getRear()'],
};

export const STUDY_CIRCULAR_QUEUE: StudyNotes = {
  title: 'Circular queue',
  whatItIs:
    'A circular queue treats a fixed array as a ring by wrapping front and rear indices back to 0 with modulo arithmetic (% MAX).',
  howItWorks: [
    'The queue is full when (rear + 1) % MAX == front.',
    'Enqueue advances rear = (rear + 1) % MAX and writes the value.',
    'Dequeue resets both indices to -1 on the last element; otherwise front = (front + 1) % MAX.',
    'Freed slots at the beginning of the array are immediately reusable.',
  ],
  whyUsed:
    'It removes the wasted-slot problem of a linear array queue while keeping all operations constant time.',
  example: 'A CPU round-robin scheduler or audio ring buffer that cycles continuously over fixed memory.',
  complexity: [
    { label: 'Enqueue', value: 'O(1)' },
    { label: 'Dequeue', value: 'O(1)' },
    { label: 'Peek', value: 'O(1)' },
    { label: 'Display', value: 'O(n)' },
  ],
  space: 'O(MAX)',
  keyOperations: ['(rear + 1) % MAX', '(front + 1) % MAX', 'wraparound'],
};

export const STUDY_SLL: StudyNotes = {
  title: 'Singly linked list',
  whatItIs:
    'A singly linked list stores elements in separate heap-allocated nodes. Each node holds a value and a next pointer to the following node.',
  howItWorks: [
    'head points to the first node, or nullptr when the list is empty.',
    'Inserting at the beginning only updates two pointers: newNode->next and head.',
    'Inserting or deleting in the middle walks a temp pointer to pos - 1 first.',
    'The final node points to nullptr to mark the end of the chain.',
  ],
  whyUsed:
    'Nodes can grow and shrink dynamically without shifting elements in contiguous memory.',
  example: 'A simple undo log or forward-only chain of train cars where you only know the next car.',
  complexity: [
    { label: 'Insert / Delete at head', value: 'O(1)' },
    { label: 'Insert / Delete at end', value: 'O(n)' },
    { label: 'Insert / Delete at pos', value: 'O(n)' },
    { label: 'Search', value: 'O(n)' },
  ],
  space: 'O(n)',
  keyOperations: ['insertAtBeginning', 'insertAtEnd', 'insertAtPosition', 'delete', 'search'],
};

export const STUDY_DLL: StudyNotes = {
  title: 'Doubly linked list',
  whatItIs:
    'A doubly linked list gives every node both a prev pointer and a next pointer so you can walk forward or backward from any node.',
  howItWorks: [
    'head->prev is nullptr and the last node’s next is nullptr.',
    'Inserting between two nodes updates up to four pointers: newNode->next, newNode->prev, successor->prev, and temp->next.',
    'Deleting a middle node stitches its neighbors directly to each other before calling delete.',
    'Backward traversal walks to the tail first, then follows prev back to nullptr.',
  ],
  whyUsed:
    'Two-way links make neighbor deletion and reverse iteration straightforward without restarting from head.',
  example: 'A music playlist queue with Previous and Next track navigation.',
  complexity: [
    { label: 'Insert / Delete at head', value: 'O(1)' },
    { label: 'Insert / Delete at end', value: 'O(n) without tail' },
    { label: 'Insert / Delete at pos', value: 'O(n)' },
    { label: 'Traverse forward / backward', value: 'O(n)' },
  ],
  space: 'O(n)',
  keyOperations: ['prev pointer', 'next pointer', 'forward traversal', 'backward traversal'],
};

export const STUDY_BST: StudyNotes = {
  title: 'Binary search tree',
  whatItIs:
    'A Binary Search Tree (BST) stores nodes with at most two children so every value in the left subtree is smaller and every value in the right subtree is larger.',
  howItWorks: [
    'Insert compares value with root->data and recurses left or right until hitting nullptr.',
    'Search follows the same left/right rule, discarding one subtree at each level.',
    'Delete handles three cases: leaf node, one child, or two children (replaced by inorder successor).',
    'Inorder traversal visits left, node, right—producing the values in sorted ascending order.',
  ],
  whyUsed:
    'Balanced BSTs keep search, insert, and delete fast while maintaining sorted order dynamically.',
  example: 'Indexing ordered keys like directory names or dictionary terms for quick range queries.',
  complexity: [
    { label: 'Search / Insert / Delete (avg)', value: 'O(log n)' },
    { label: 'Search / Insert / Delete (worst)', value: 'O(n)' },
    { label: 'In / Pre / Postorder', value: 'O(n)' },
  ],
  space: 'O(h) recursion stack',
  keyOperations: ['insert', 'search', 'deleteNode', 'inorder', 'preorder', 'postorder'],
};

export const STUDY_GRAPH: StudyNotes = {
  title: 'Graphs',
  whatItIs:
    'A graph models entities (nodes/vertices) connected by relationships (edges). This lab stores undirected edges in an adjacency list: map<int, vector<int>>.',
  howItWorks: [
    'Breadth-First Search (BFS) uses a queue to visit nodes level by level from the start node.',
    'Depth-First Search (DFS) uses recursion to follow one path as deep as possible before backtracking.',
    'Both mark nodes as visited right away so cycles do not cause infinite loops.',
    'Unreachable nodes in disconnected graphs stay unvisited.',
  ],
  whyUsed:
    'Graphs represent networks where connections can loop or branch freely rather than forming a strict hierarchy.',
  example: 'Road maps, social networks, and web link crawlers all rely on BFS and DFS traversals.',
  complexity: [
    { label: 'BFS traversal', value: 'O(V + E)' },
    { label: 'DFS traversal', value: 'O(V + E)' },
    { label: 'Add edge (adj list)', value: 'O(1)' },
  ],
  space: 'O(V)',
  keyOperations: ['addEdge(u, v)', 'bfs(start)', 'dfs(node, visited)'],
};
