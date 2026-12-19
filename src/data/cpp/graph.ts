import { defineCpp } from '../../lib/cpp';

export const graphProgram = defineCpp(
  'graphs',
  'graph.cpp',
  String.raw`
#include <iostream>
#include <map>
#include <vector>
#include <queue>
using namespace std;

map<int, vector<int>> adj;

void addEdge(int u, int v) {
    adj[u].push_back(v);
    adj[v].push_back(u);
}

void bfs(int start) {                                 //@bfsFn
    map<int, bool> visited;                           //@bfsInit
    queue<int> q;
    visited[start] = true;                            //@bfsMarkStart
    q.push(start);                                    //@bfsPushStart
    while (!q.empty()) {                              //@bfsLoop
        int node = q.front();                         //@bfsFront
        q.pop();
        cout << node << " ";                          //@bfsVisit
        for (int neighbor : adj[node]) {              //@bfsNeighbors
            if (!visited[neighbor]) {                 //@bfsCheck
                visited[neighbor] = true;             //@bfsMark
                q.push(neighbor);                     //@bfsPush
            }
        }
    }
}                                                     //@bfsDone

void dfs(int node, map<int, bool>& visited) {         //@dfsFn
    visited[node] = true;                             //@dfsMark
    cout << node << " ";                              //@dfsVisit
    for (int neighbor : adj[node]) {                  //@dfsNeighbors
        if (!visited[neighbor]) {                     //@dfsCheck
            dfs(neighbor, visited);                   //@dfsCall
        }
    }
}                                                     //@dfsReturn

int main() {
    addEdge(0, 1);
    addEdge(0, 2);
    addEdge(1, 3);
    bfs(0);
    return 0;
}
`,
);
