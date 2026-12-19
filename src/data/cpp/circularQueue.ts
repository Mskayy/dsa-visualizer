import { defineCpp } from '../../lib/cpp';
import type { CodeProgram } from '../../lib/cpp';

const CIRCULAR_QUEUE_RAW = String.raw`
#include <iostream>
using namespace std;

const int MAX = {{MAX}};
int cq[MAX];
int front = -1, rear = -1;

void enqueue(int value) {                             //@enqFn
    if ((rear + 1) % MAX == front) {                  //@enqCheck
        cout << "Circular queue is full\n";           //@full
        return;
    }
    if (front == -1) front = 0;                       //@enqFirst
    rear = (rear + 1) % MAX;                          //@enqMove
    cq[rear] = value;                                 //@enqWrite
}

int dequeue() {                                       //@deqFn
    if (front == -1) {                                //@deqCheck
        cout << "Circular queue is empty\n";          //@empty
        return -1;
    }
    int value = cq[front];                            //@deqRead
    if (front == rear) {                              //@deqLast
        front = rear = -1;                            //@deqResetBoth
    } else {
        front = (front + 1) % MAX;                    //@deqMove
    }
    return value;                                     //@deqReturn
}

int peek() {                                          //@peekFn
    if (front == -1) {                                //@peekCheck
        cout << "Circular queue is empty\n";          //@peekEmpty
        return -1;
    }
    return cq[front];                                 //@peekReturn
}

void display() {                                      //@displayFn
    if (front == -1) {                                //@displayEmpty
        cout << "Circular queue is empty\n";
        return;
    }
    int i = front;                                    //@displayInit
    while (true) {
        cout << cq[i] << " ";                         //@displayVisit
        if (i == rear) break;                         //@displayStop
        i = (i + 1) % MAX;                            //@displayNext
    }
}

int main() {
    enqueue(10);
    enqueue(20);
    enqueue(30);
    dequeue();
    enqueue(40);
    display();
    return 0;
}
`;

export function getCircularQueueProgram(max: number): CodeProgram {
  return defineCpp('circular-queue', 'circular_queue.cpp', CIRCULAR_QUEUE_RAW, { MAX: max });
}
