# Walking subtrees (deep dive)

**What this is.** `walkChildren` and `collectChildren` in depth: what they send, every check they make, why they
throw instead of stopping, and how to build content loaders and sync jobs on them. **When to use it.** Static site
generators, search indexers, sitemaps, migrations, any job that must see every content below a node.

Quick example:

```ts
import { walkChildren } from '@exponentialcms/query';

for await (const node of walkChildren<{ name: string; urlAlias: string }>(client, { parentId: 2, depth: 10, selection: 'name urlAlias' })) {
  console.log(node.id, node.location?.id, node.urlAlias);
}
```

## What it sends

One request per page, always the same document (`walkDocument(selection)`):

```graphql
query ExponentialWalkChildren($parentId: Int!, $classes: [String!], $depth: Int, $first: Int, $after: String, $language: String, $sortField: ContentSortField, $sortOrder: SortOrder) {
  children(parentId: $parentId, classes: $classes, depth: $depth, first: $first, after: $after, language: $language, sortField: $sortField, sortOrder: $sortOrder) {
    pageInfo { hasNextPage endCursor }
    nodes { id remoteId modified location { id } SELECTION }
  }
}
```

with `parentId`, `depth` (1), `first` (`pageSize`, 100), `sortField` (`PATH`), `sortOrder` (`ASC`), and `classes`,
`language` and `after` when they apply. No `totalCount`: a walk does not need it.

Because the document never changes, it can be stored as a persisted query on sites that only accept those.

## What every node carries

| Field | |
|---|---|
| `id` | the content object id |
| `remoteId` | the object's remote id (stable across installations) |
| `modified` | ISO 8601; compare it to skip unchanged content |
| `location.id` | the node it was found at; with several locations, the same object can come once per location |
| your selection | |

## Why it throws

A loader that deletes "what is no longer on the CMS" deletes everything it did not see. If a walk ended early and
quietly, the loader would delete live content. So the walk either reaches the true end, or throws:

| Check | Error message |
|---|---|
| `parentId` is a positive integer | `parentId is a node id (a positive integer)` (TypeError) |
| `pageSize`, `depth`, `maxPages` are positive integers | `... is a positive integer` (TypeError) |
| the selection passes `checkSelection` | the selection's error (TypeError) |
| the parent can be read (`children` is not `null`) | `node <id> cannot be read` |
| each page has `nodes` (an array) and `pageInfo` | `a page of the walk has no nodes or no pageInfo` |
| each node has a numeric `id` | `a page of the walk holds an empty node` |
| no content comes twice at the same location | `content <id> came twice at the same place (the tree changed during the walk)` |
| `hasNextPage` is `true` or `false` | `a page of the walk does not say whether there is a next one` |
| `hasNextPage: true` comes with an `endCursor` | `the server said there is a next page but gave no cursor` |
| no cursor repeats | `the server repeated the cursor <cursor>` |
| at most `maxPages` pages | `more than <n> pages below node <id>` |
| the signal is not aborted, before each page | the signal's reason (an `AbortError` `DOMException` by default) |

Errors of the client (network, rate limit, GraphQL errors) pass through unchanged.

The checks of the options run when the walk starts (the first `next()`), not when `walkChildren()` is called. Nodes of
pages already read have been yielded when a later page fails: `walkChildren` gives you what it read; `collectChildren`
gives you nothing.

## What it cannot detect

A tree that changes during the walk can move a node past the cursor: an item inserted before the cursor shifts later
items, so one may be skipped without any visible sign. The walk notices repeats, not gaps. Therefore:

- run walks when editing is quiet, or accept that a walk is a snapshot "at about this time";
- never delete on a single walk's absence alone for important data: confirm with a second walk, or check the
  object's `node(id:)` before deleting;
- keep `sortField: 'PATH'` (the default): new content is less likely to land before the cursor than with
  `PUBLISHED`.

## A loader that syncs

```ts
import { collectChildren } from '@exponentialcms/query';

interface Stored { modified: string | null; name: string }
declare const store: Map<number, Stored>;
declare function render(id: number, name: string): Promise<void>;

const nodes = await collectChildren<{ name: string }>(client, { parentId: 2, depth: 10, selection: 'name' });
// collectChildren returned, so the walk reached the end: deleting the rest is safe
const live = new Set(nodes.map((n) => n.id));
for (const n of nodes) {
  if (store.get(n.id)?.modified !== n.modified) await render(n.id, n.name);
  store.set(n.id, { modified: n.modified, name: n.name });
}
for (const id of store.keys()) if (!live.has(id)) store.delete(id);
```

## Large trees

| Concern | Advice |
|---|---|
| request count | `pageSize` 100 (the server's maximum); 10 000 items is 100 requests |
| rate limits | sign in with a key (600 per minute) or ask for a higher limit; the anonymous limit (120 per minute per address) is reached by a walk of 12 000 items |
| memory | `walkChildren` streams; `collectChildren` keeps all nodes |
| time | a `signal` with `AbortSignal.timeout(ms)` bounds it |
| `maxPages` | set it a little above what you expect, so a runaway walk fails early |
| the complexity limit | the selection times `pageSize` counts; keep selections small, or lower `pageSize` |

## Depth

`depth: 1` reads the children only; `depth: n` the subtree n levels deep, in one list (not nested). For "everything",
pick a depth larger than your tree, for example 20.

## Using another client

Anything with `request(document, variables)` that returns the data and **throws on GraphQL errors** works. A client
that returns `null` data on an error would make the walk fail with `node <id> cannot be read`, which is still safe.
