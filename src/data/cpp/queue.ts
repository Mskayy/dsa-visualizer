import { defineCpp } from '../../lib/cpp';
import type { CodeProgram } from '../../lib/cpp';

const QUEUE_RAW = String.raw`
#include <iostream>
using namespace std;

const int MAX = {{MAX}};
int queueArr[MAX];
int front = -1, rear = -1;

void enqueue(int value) {                             //@enqFn
    if (rear == MAX - 1) {                            //@enqCheck
        cout << "Queue is full\n";                    //@full
        return;
    }
    if (front == -1) front = 0;                       //@enqFirst
    rear++;                                           //@enqInc
    queueArr[rear] = value;                           //@enqWrite
}

int dequeue() {                                       //@deqFn
    if (front == -1) {                                //@deqCheck
        cout << "Queue is empty\n";                   //@empty
        return -1;
    }
    int value = queueArr[front];                      //@deqRead
    front++;                                          //@deqInc
    if (front > rear) front = rear = -1;              //@deqReset
    return value;                                     //@deqReturn
}

int getFront() {                                      //@frontFn
    if (front == -1) {                                //@frontCheck
        cout << "Queue is empty\n";                   //@frontEmpty
        return -1;
    }
    return queueArr[front];                           //@frontReturn
}

int getRear() {                                       //@rearFn
    if (rear == -1) {                                 //@rearCheck
        cout << "Queue is empty\n";                   //@rearEmpty
        return -1;
    }
    return queueArr[rear];                            //@rearReturn
}

void display() {                                      //@displayFn
    if (front == -1) {                                //@displayEmpty
        cout << "Queue is empty\n";
        return;
    }
    for (int i = front; i <= rear; i++) {             //@displayLoop
        cout << queueArr[i] << " ";                   //@displayVisit
    }
}

int main() {
    enqueue(10);
    enqueue(20);
    enqueue(30);
    display();
    cout << "\nDequeued: " << dequeue() << endl;
    return 0;
}
`;

export function getQueueProgram(max: number): CodeProgram {
  return defineCpp('queue', 'queue.cpp', QUEUE_RAW, { MAX: max });
}
