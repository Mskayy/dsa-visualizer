import { defineCpp } from '../../lib/cpp';

export const bstProgram = defineCpp(
  'bst',
  'bst.cpp',
  String.raw`
#include <iostream>
using namespace std;

struct Node {
    int data;
    Node* left;
    Node* right;
    Node(int v) { data = v; left = right = nullptr; }
};

Node* insert(Node* root, int value) {                 //@insFn
    if (root == nullptr) {                            //@insNull
        return new Node(value);                       //@insNew
    }
    if (value < root->data) {                         //@insLess
        root->left = insert(root->left, value);       //@insLeft
    } else if (value > root->data) {                  //@insGreater
        root->right = insert(root->right, value);     //@insRight
    }
    return root;                                      //@insReturn
}

Node* search(Node* root, int value) {                 //@srFn
    if (root == nullptr || root->data == value) {     //@srBase
        return root;                                  //@srReturn
    }
    if (value < root->data) {                         //@srLess
        return search(root->left, value);             //@srLeft
    }
    return search(root->right, value);                //@srRight
}

Node* findMin(Node* root) {                           //@minFn
    while (root->left != nullptr) {                   //@minLoop
        root = root->left;                            //@minAdvance
    }
    return root;                                      //@minReturn
}

Node* deleteNode(Node* root, int value) {             //@delFn
    if (root == nullptr) return root;                 //@delNull
    if (value < root->data) {                         //@delLess
        root->left = deleteNode(root->left, value);   //@delLeft
    } else if (value > root->data) {                  //@delGreater
        root->right = deleteNode(root->right, value); //@delRight
    } else {
        if (root->left == nullptr) {                  //@delNoLeft
            Node* temp = root->right;                 //@delTakeRight
            delete root;
            return temp;                              //@delReturnRight
        } else if (root->right == nullptr) {          //@delNoRight
            Node* temp = root->left;                  //@delTakeLeft
            delete root;
            return temp;                              //@delReturnLeft
        }
        Node* successor = findMin(root->right);       //@delSuccessor
        root->data = successor->data;                 //@delCopy
        root->right = deleteNode(root->right, successor->data);//@delRecurse
    }
    return root;                                      //@delReturn
}

void inorder(Node* root) {                            //@inFn
    if (root == nullptr) return;                      //@inNull
    inorder(root->left);                              //@inLeft
    cout << root->data << " ";                        //@inVisit
    inorder(root->right);                             //@inRight
}

void preorder(Node* root) {                           //@preFn
    if (root == nullptr) return;                      //@preNull
    cout << root->data << " ";                        //@preVisit
    preorder(root->left);                             //@preLeft
    preorder(root->right);                            //@preRight
}

void postorder(Node* root) {                          //@postFn
    if (root == nullptr) return;                      //@postNull
    postorder(root->left);                            //@postLeft
    postorder(root->right);                           //@postRight
    cout << root->data << " ";                        //@postVisit
}

int main() {
    Node* root = nullptr;
    root = insert(root, 50);
    root = insert(root, 30);
    root = insert(root, 70);
    inorder(root);
    return 0;
}
`,
);
