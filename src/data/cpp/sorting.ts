import { defineCpp } from '../../lib/cpp';

export const bubbleSortProgram = defineCpp(
  'bubble-sort',
  'bubble_sort.cpp',
  String.raw`
#include <iostream>
#include <algorithm>
using namespace std;

void bubbleSort(int arr[], int n) {                   //@fn
    for (int i = 0; i < n - 1; i++) {                 //@outer
        bool swapped = false;                         //@flag
        for (int j = 0; j < n - i - 1; j++) {         //@inner
            if (arr[j] > arr[j + 1]) {                //@compare
                swap(arr[j], arr[j + 1]);             //@swap
                swapped = true;
            }
        }
        if (!swapped) break;                          //@early
    }
}                                                     //@done

int main() {
    int arr[] = {40, 10, 30, 20, 50};
    int n = 5;
    bubbleSort(arr, n);
    for (int i = 0; i < n; i++) cout << arr[i] << " ";
    return 0;
}
`,
);

export const selectionSortProgram = defineCpp(
  'selection-sort',
  'selection_sort.cpp',
  String.raw`
#include <iostream>
#include <algorithm>
using namespace std;

void selectionSort(int arr[], int n) {                //@fn
    for (int i = 0; i < n - 1; i++) {                 //@outer
        int minIndex = i;                             //@initMin
        for (int j = i + 1; j < n; j++) {             //@inner
            if (arr[j] < arr[minIndex]) {             //@compare
                minIndex = j;                         //@newMin
            }
        }
        if (minIndex != i) {                          //@check
            swap(arr[i], arr[minIndex]);              //@swap
        }
    }
}                                                     //@done

int main() {
    int arr[] = {40, 10, 30, 20, 50};
    int n = 5;
    selectionSort(arr, n);
    for (int i = 0; i < n; i++) cout << arr[i] << " ";
    return 0;
}
`,
);

export const insertionSortProgram = defineCpp(
  'insertion-sort',
  'insertion_sort.cpp',
  String.raw`
#include <iostream>
using namespace std;

void insertionSort(int arr[], int n) {                //@fn
    for (int i = 1; i < n; i++) {                     //@outer
        int key = arr[i];                             //@key
        int j = i - 1;                                //@initJ
        while (j >= 0 && arr[j] > key) {              //@compare
            arr[j + 1] = arr[j];                      //@shift
            j--;
        }
        arr[j + 1] = key;                             //@insert
    }
}                                                     //@done

int main() {
    int arr[] = {40, 10, 30, 20, 50};
    int n = 5;
    insertionSort(arr, n);
    for (int i = 0; i < n; i++) cout << arr[i] << " ";
    return 0;
}
`,
);

export const mergeSortProgram = defineCpp(
  'merge-sort',
  'merge_sort.cpp',
  String.raw`
#include <iostream>
#include <vector>
using namespace std;

void merge(int arr[], int left, int mid, int right) { //@merge
    int n1 = mid - left + 1;
    int n2 = right - mid;
    vector<int> L(n1), R(n2);
    for (int i = 0; i < n1; i++) L[i] = arr[left + i];//@copyL
    for (int j = 0; j < n2; j++) R[j] = arr[mid+1+j]; //@copyR
    int i = 0, j = 0, k = left;                       //@initIdx
    while (i < n1 && j < n2) {                        //@while
        if (L[i] <= R[j]) {                           //@compare
            arr[k] = L[i];                            //@takeL
            i++;
        } else {
            arr[k] = R[j];                            //@takeR
            j++;
        }
        k++;
    }
    while (i < n1) { arr[k] = L[i]; i++; k++; }       //@restL
    while (j < n2) { arr[k] = R[j]; j++; k++; }       //@restR
}

void mergeSort(int arr[], int left, int right) {      //@sort
    if (left >= right) return;                        //@base
    int mid = left + (right - left) / 2;              //@mid
    mergeSort(arr, left, mid);                        //@leftCall
    mergeSort(arr, mid + 1, right);                   //@rightCall
    merge(arr, left, mid, right);                     //@mergeCall
}                                                     //@done

int main() {
    int arr[] = {40, 10, 30, 20, 50};
    int n = 5;
    mergeSort(arr, 0, n - 1);
    for (int i = 0; i < n; i++) cout << arr[i] << " ";
    return 0;
}
`,
);

export const quickSortProgram = defineCpp(
  'quick-sort',
  'quick_sort.cpp',
  String.raw`
#include <iostream>
#include <algorithm>
using namespace std;

int partition(int arr[], int low, int high) {         //@partition
    int pivot = arr[high];                            //@pivot
    int i = low - 1;                                  //@initI
    for (int j = low; j < high; j++) {                //@loop
        if (arr[j] < pivot) {                         //@compare
            i++;                                      //@incI
            swap(arr[i], arr[j]);                     //@swap
        }
    }
    swap(arr[i + 1], arr[high]);                      //@placePivot
    return i + 1;                                     //@return
}

void quickSort(int arr[], int low, int high) {        //@quick
    if (low < high) {                                 //@base
        int p = partition(arr, low, high);            //@callPartition
        quickSort(arr, low, p - 1);                   //@left
        quickSort(arr, p + 1, high);                  //@right
    }
}                                                     //@done

int main() {
    int arr[] = {40, 10, 30, 20, 50};
    int n = 5;
    quickSort(arr, 0, n - 1);
    for (int i = 0; i < n; i++) cout << arr[i] << " ";
    return 0;
}
`,
);
