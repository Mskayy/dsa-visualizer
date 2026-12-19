import { defineCpp } from '../../lib/cpp';

export const ARRAY_CAPACITY = 12;

export const arraysProgram = defineCpp(
  'arrays',
  'array_operations.cpp',
  String.raw`
#include <iostream>
using namespace std;

const int CAPACITY = 12;
int arr[CAPACITY];
int n = 0;

int access(int index) {                               //@accessFn
    if (index < 0 || index >= n) {                    //@accessBounds
        return -1;                                    //@accessInvalid
    }
    return arr[index];                                //@accessRead
}

bool update(int index, int value) {                   //@updateFn
    if (index < 0 || index >= n) {                    //@updateBounds
        return false;                                 //@updateInvalid
    }
    arr[index] = value;                               //@updateWrite
    return true;                                      //@updateDone
}

bool insertAt(int index, int value) {                 //@insertFn
    if (n == CAPACITY) {                              //@insertFull
        return false;                                 //@insertFullReturn
    }
    if (index < 0 || index > n) {                     //@insertBounds
        return false;                                 //@insertInvalid
    }
    for (int i = n; i > index; i--) {                 //@insertLoop
        arr[i] = arr[i - 1];                          //@insertShift
    }
    arr[index] = value;                               //@insertWrite
    n++;                                              //@insertGrow
    return true;
}

bool deleteAt(int index) {                            //@deleteFn
    if (n == 0) {                                     //@deleteEmpty
        return false;                                 //@deleteEmptyReturn
    }
    if (index < 0 || index >= n) {                    //@deleteBounds
        return false;                                 //@deleteInvalid
    }
    for (int i = index; i < n - 1; i++) {             //@deleteLoop
        arr[i] = arr[i + 1];                          //@deleteShift
    }
    n--;                                              //@deleteShrink
    return true;
}

void traverse() {                                     //@traverseFn
    for (int i = 0; i < n; i++) {                     //@traverseLoop
        cout << arr[i] << " ";                        //@traverseVisit
    }
}                                                     //@traverseDone

int search(int target) {                              //@searchFn
    for (int i = 0; i < n; i++) {                     //@searchLoop
        if (arr[i] == target) return i;               //@searchCompare
    }
    return -1;                                        //@searchNotFound
}

int main() {
    insertAt(0, 40);
    insertAt(1, 10);
    insertAt(2, 30);
    traverse();
    cout << "\nFound at: " << search(30) << endl;
    return 0;
}
`,
);
