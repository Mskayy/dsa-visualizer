import { defineCpp } from '../../lib/cpp';

export const linearSearchProgram = defineCpp(
  'linear-search',
  'linear_search.cpp',
  String.raw`
#include <iostream>
using namespace std;

int linearSearch(int arr[], int n, int target) {      //@fn
    for (int i = 0; i < n; i++) {                     //@loop
        if (arr[i] == target) {                       //@compare
            return i;                                 //@found
        }
    }
    return -1;                                        //@notFound
}

int main() {
    int arr[] = {40, 10, 30, 20, 50};
    int n = 5;
    int idx = linearSearch(arr, n, 30);
    cout << "Index: " << idx << endl;
    return 0;
}
`,
);

export const binarySearchProgram = defineCpp(
  'binary-search',
  'binary_search.cpp',
  String.raw`
#include <iostream>
using namespace std;

int binarySearch(int arr[], int n, int target) {      //@fn
    int low = 0, high = n - 1;                        //@init
    while (low <= high) {                             //@loop
        int mid = low + (high - low) / 2;             //@mid
        if (arr[mid] == target) {                     //@compareEq
            return mid;                               //@found
        } else if (arr[mid] < target) {               //@compareLess
            low = mid + 1;                            //@goRight
        } else {
            high = mid - 1;                           //@goLeft
        }
    }
    return -1;                                        //@notFound
}

int main() {
    int arr[] = {10, 20, 30, 40, 50};
    int n = 5;
    int idx = binarySearch(arr, n, 40);
    cout << "Index: " << idx << endl;
    return 0;
}
`,
);
