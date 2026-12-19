import { defineCpp } from '../../lib/cpp';

export const doublyLinkedListProgram = defineCpp(
  'doubly-linked-list',
  'doubly_linked_list.cpp',
  String.raw`
#include <iostream>
using namespace std;

struct Node {
    int data;
    Node* prev;
    Node* next;
    Node(int v) { data = v; prev = next = nullptr; }
};

Node* head = nullptr;

void insertAtBeginning(int value) {                   //@ibFn
    Node* newNode = new Node(value);                  //@ibNew
    newNode->next = head;                             //@ibLink
    if (head != nullptr) head->prev = newNode;        //@ibPrev
    head = newNode;                                   //@ibHead
}

void insertAtEnd(int value) {                         //@ieFn
    Node* newNode = new Node(value);                  //@ieNew
    if (head == nullptr) {                            //@ieEmpty
        head = newNode; return;                       //@ieHead
    }
    Node* temp = head;                                //@ieTemp
    while (temp->next != nullptr) {                   //@ieLoop
        temp = temp->next;                            //@ieAdvance
    }
    temp->next = newNode;                             //@ieLink
    newNode->prev = temp;                             //@iePrev
}

void insertAtPosition(int pos, int value) {           //@ipFn
    if (pos == 0) {                                   //@ipZero
        insertAtBeginning(value); return;             //@ipCallBegin
    }
    Node* temp = head;                                //@ipTemp
    for (int i = 0; i < pos - 1 && temp != nullptr; i++) {//@ipLoop
        temp = temp->next;                            //@ipAdvance
    }
    if (temp == nullptr) {                            //@ipInvalid
        cout << "Invalid position\n"; return;         //@ipInvalidMsg
    }
    Node* newNode = new Node(value);                  //@ipNew
    newNode->next = temp->next;                       //@ipNext
    newNode->prev = temp;                             //@ipPrev
    if (temp->next != nullptr) {
        temp->next->prev = newNode;                   //@ipFixPrev
    }
    temp->next = newNode;                             //@ipLink
}

void deleteAtBeginning() {                            //@dbFn
    if (head == nullptr) {                            //@dbEmpty
        cout << "List is empty\n"; return;            //@dbEmptyMsg
    }
    Node* temp = head;                                //@dbTemp
    head = head->next;                                //@dbHead
    if (head != nullptr) head->prev = nullptr;        //@dbFixPrev
    delete temp;                                      //@dbDelete
}

void deleteAtEnd() {                                  //@deFn
    if (head == nullptr) {                            //@deEmpty
        cout << "List is empty\n"; return;            //@deEmptyMsg
    }
    if (head->next == nullptr) {                      //@deSingle
        delete head; head = nullptr; return;          //@deSingleDelete
    }
    Node* temp = head;                                //@deTemp
    while (temp->next != nullptr) {                   //@deLoop
        temp = temp->next;                            //@deAdvance
    }
    temp->prev->next = nullptr;                       //@deUnlink
    delete temp;                                      //@deDelete
}

void deleteAtPosition(int pos) {                      //@dpFn
    if (head == nullptr) {                            //@dpEmpty
        cout << "List is empty\n"; return;            //@dpEmptyMsg
    }
    if (pos == 0) {                                   //@dpZero
        deleteAtBeginning(); return;                  //@dpCallBegin
    }
    Node* temp = head;                                //@dpTemp
    for (int i = 0; i < pos && temp != nullptr; i++) {//@dpLoop
        temp = temp->next;                            //@dpAdvance
    }
    if (temp == nullptr) {                            //@dpInvalid
        cout << "Invalid position\n"; return;         //@dpInvalidMsg
    }
    temp->prev->next = temp->next;                    //@dpLinkNext
    if (temp->next != nullptr) {
        temp->next->prev = temp->prev;                //@dpLinkPrev
    }
    delete temp;                                      //@dpDelete
}

void traverseForward() {                              //@fwdFn
    Node* temp = head;                                //@fwdTemp
    while (temp != nullptr) {                         //@fwdLoop
        cout << temp->data << " <-> ";                //@fwdVisit
        temp = temp->next;                            //@fwdAdvance
    }
    cout << "NULL\n";                                 //@fwdEnd
}

void traverseBackward() {                             //@bwdFn
    if (head == nullptr) {                            //@bwdEmpty
        cout << "NULL\n"; return;
    }
    Node* temp = head;                                //@bwdTemp
    while (temp->next != nullptr) {                   //@bwdToTail
        temp = temp->next;                            //@bwdNext
    }
    while (temp != nullptr) {                         //@bwdLoop
        cout << temp->data << " <-> ";                //@bwdVisit
        temp = temp->prev;                            //@bwdPrev
    }
    cout << "NULL\n";                                 //@bwdEnd
}

int main() {
    insertAtEnd(10);
    insertAtEnd(20);
    insertAtBeginning(5);
    traverseForward();
    traverseBackward();
    return 0;
}
`,
);
