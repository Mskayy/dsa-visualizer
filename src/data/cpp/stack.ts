import { defineCpp } from '../../lib/cpp';
import type { CodeProgram } from '../../lib/cpp';

const STACK_RAW = String.raw`
#include <iostream>
using namespace std;

const int MAX = {{MAX}};
int stackArr[MAX];
int top = -1;

bool isEmpty() { return top == -1; }
bool isFull() { return top == MAX - 1; }

void push(int value) {                                //@pushFn
    if (isFull()) {                                   //@pushCheck
        cout << "Stack Overflow\n";                   //@overflow
        return;
    }
    top++;                                            //@pushInc
    stackArr[top] = value;                            //@pushWrite
}

int pop() {                                           //@popFn
    if (isEmpty()) {                                  //@popCheck
        cout << "Stack Underflow\n";                  //@underflow
        return -1;
    }
    int value = stackArr[top];                        //@popRead
    top--;                                            //@popDec
    return value;                                     //@popReturn
}

int peek() {                                          //@peekFn
    if (isEmpty()) {                                  //@peekCheck
        cout << "Stack is empty\n";                   //@peekEmpty
        return -1;
    }
    return stackArr[top];                             //@peekReturn
}

void display() {                                      //@displayFn
    if (isEmpty()) {                                  //@displayEmpty
        cout << "Stack is empty\n";
        return;
    }
    for (int i = top; i >= 0; i--) {                  //@displayLoop
        cout << stackArr[i] << " ";                   //@displayVisit
    }
}

int main() {
    push(10);
    push(20);
    push(30);
    display();
    cout << "\nPopped: " << pop() << endl;
    return 0;
}
`;

export function getStackProgram(max: number): CodeProgram {
  return defineCpp('stack', 'stack.cpp', STACK_RAW, { MAX: max });
}
