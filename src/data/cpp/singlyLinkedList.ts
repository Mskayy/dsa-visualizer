import { defineCpp } from '../../lib/cpp';

export const singlyLinkedListProgram = defineCpp(
  'singly-linked-list',
  'singly_linked_list.cpp',
  String.raw`
#include <iostream>
using namespace std;

struct Node {
    int data;
    Node* next;
    Node(int value) { data = value; next = nullptr; }
};

Node* head = nullptr;

void insertAtBeginning(int value) {                   //@ibFn
    Node* newNode = new Node(value);                  //@ibNew
    newNode->next = head;                             //@ibLink
    head = newNode;                                   //@ibHead
}

void insertAtEnd(int value) {                         //@ieFn
    Node* newNode = new Node(value);                  //@ieNew
    if (head == nullptr) {                            //@ieEmpty
        head = newNode;                               //@ieHead
        return;
    }
    Node* temp = head;                                //@ieTemp
    while (temp->next != nullptr) {                   //@ieLoop
        temp = temp->next;                            //@ieAdvance
    }
    temp->next = newNode;                             //@ieLink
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
    newNode->next = temp->next;                       //@ipLinkNext
    temp->next = newNode;                             //@ipLinkPrev
}

void deleteAtBeginning() {                            //@dbFn
    if (head == nullptr) {                            //@dbEmpty
        cout << "List is empty\n"; return;            //@dbEmptyMsg
    }
    Node* temp = head;                                //@dbTemp
    head = head->next;                                //@dbHead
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
    while (temp->next->next != nullptr) {             //@deLoop
        temp = temp->next;                            //@deAdvance
    }
    delete temp->next;                                //@deDelete
    temp->next = nullptr;                             //@deUnlink
}

void deleteAtPosition(int pos) {                      //@dpFn
    if (head == nullptr) {                            //@dpEmpty
        cout << "List is empty\n"; return;            //@dpEmptyMsg
    }
    if (pos == 0) {                                   //@dpZero
        deleteAtBeginning(); return;                  //@dpCallBegin
    }
    Node* temp = head;                                //@dpTemp
    for (int i = 0; i < pos - 1 && temp != nullptr; i++) {//@dpLoop
        temp = temp->next;                            //@dpAdvance
    }
    if (temp == nullptr || temp->next == nullptr) {   //@dpInvalid
        cout << "Invalid position\n"; return;         //@dpInvalidMsg
    }
    Node* target = temp->next;                        //@dpTarget
    temp->next = target->next;                        //@dpLink
    delete target;                                    //@dpDelete
}

int search(int value) {                               //@srFn
    Node* temp = head;                                //@srTemp
    int index = 0;                                    //@srInit
    while (temp != nullptr) {                         //@srLoop
        if (temp->data == value) return index;        //@srCompare
        temp = temp->next;                            //@srAdvance
        index++;
    }
    return -1;                                        //@srNotFound
}

void traverse() {                                     //@trFn
    Node* temp = head;                                //@trTemp
    while (temp != nullptr) {                         //@trLoop
        cout << temp->data << " -> ";                 //@trVisit
        temp = temp->next;                            //@trAdvance
    }
    cout << "NULL\n";                                 //@trEnd
}

int main() {
    insertAtEnd(10);
    insertAtEnd(20);
    insertAtBeginning(5);
    traverse();
    return 0;
}
`,
);
