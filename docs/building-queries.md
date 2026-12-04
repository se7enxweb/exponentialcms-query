# Building queries (deep dive)

**What this is.** Exactly what each builder writes: the document, the variables, the answer's shape, and the rules
behind them. **When to use it.** Debugging a query, writing a mock, storing persisted queries, or reviewing what is
sent to the server.

Quick example, a builder's output:

```ts
import { nodeQuery } from '@exponentialcms/query';

const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ classes: ['ng_article'], first: 2 }, 'name url');
q.document;
// query ExponentialNode($nodeUrlAlias: String, $listClasses: [String!], $listFirst: Int) {
//   node(urlAlias: $nodeUrlAlias) { name children(classes: $listClasses, first: $listFirst) {
//     totalCount pageInfo { hasNextPage endCursor } nodes { name url } } } }
q.variables;
// { nodeUrlAlias: 'news', listClasses: ['ng_article'], listFirst: 2 }
```

(The real document is on one line; it is wrapped here to read.)

## Principles

1. **Values are variables.** Every value you pass becomes a GraphQL variable with a declared type. Nothing you pass
   as a value is ever pasted into the document text.
2. **Selections are code.** The fields you select are pasted into the document, after `checkSelection`. They must
   come from your source code, never from a visitor.
3. **Documents are one line** and have a fixed operation name, so they are stable to store as persisted queries
   and easy to find in logs.
4. **Builders are pure.** Same input, same output; no state, no I/O. `NodeQuery` builds the document every time
   `document` or `variables` is read.

## Finding a node

| `NodeBy` | Argument | Variable type |
|---|---|---|
| `{ id }` | `node(id: $nodeId)` | `Int` |
| `{ remoteId }` | `node(remoteId: $nodeRemoteId)` | `String` |
| `{ path }` | `node(path: $nodePath)` | `String` |
| `{ urlAlias }` | `node(urlAlias: $nodeUrlAlias)` | `String` |

- `id` is the **node** (location) id. An object id is not a node id; for an object at its main location, use the
  server's `content(id:)` query yourself, or find its node first.
- `urlAlias` is relative to the siteaccess's root; `''` or `'/'` is the root itself. Leading slashes are accepted by
  the server.
- With `language`, the node is read in that translation when it has one; `language` in the answer says what was read.
- A missing or unreadable node is `null`.

## The answer shapes

| Builder | Answer |
|---|---|
| `nodeQuery(by, sel)` | `{ node: { ...sel } \| null }` |
| `nodeQuery(by, sel).children(args, listSel)` | `{ node: { ...sel, children: { totalCount?, pageInfo: { hasNextPage, endCursor }, nodes: [{ ...listSel }] } } \| null }` |
| `childrenQuery(parent, args, sel)` | `{ children: { totalCount?, pageInfo, nodes } }` |
| `searchQuery(args, sel)` | `{ search: { totalCount, engine, facets?, pageInfo, nodes } }` |
| `walkChildren` (one page) | `{ children: { pageInfo, nodes: [{ id, remoteId, modified, location: { id }, ...sel }] } \| null }` |

`totalCount` is present unless `total` is `false`. `facets` is present when `facets` was non-empty.

A TypeScript type for a list answer you can reuse:

```ts
export interface ListPage<T> {
  totalCount?: number;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  nodes: T[];
}
export interface NodeWithList<TNode, TItem> {
  node: (TNode & { children: ListPage<TItem> }) | null;
}
```

## Typing answers

Builders take an answer type parameter that rides along in `BuiltQuery.__data`:

```ts
import { childrenQuery } from '@exponentialcms/query';

type Data = { children: { nodes: { name: string }[] } };
const q = childrenQuery<Data>(556, { first: 5 }, 'name', false);
const data = await client.request<NonNullable<typeof q.__data>>(q.document, q.variables);
```

Nothing checks that the type matches the selection. Generate the types of your classes with
`@exponentialcms/codegen` and use `Pick<>` on them to keep both in step.

## Errors the builders throw

All are `TypeError`, thrown synchronously, before anything is sent:

| Message | When |
|---|---|
| `A node is found by exactly one of id, remoteId, path and urlAlias` | `NodeBy` with zero, two, or an unknown key |
| `A selection names at least one field` | an empty or blank selection |
| `The selection has unbalanced braces` | |
| `A selection may not hold a comment or an unclosed string` | `#`, or a `"` without its pair |
| `A selection may not hold a block string` | `"""` |
| `A selection is fields, not an operation` | starts with `query`, `mutation`, `subscription`, `fragment` |
| `Not an argument: <name>` | an unknown key in `ListArgs` or `SearchArgs` (when built) |
| `A search needs a text or a filter` | `searchQuery` without text and filters |

## Combining with your own documents

The builders cover the common reads. For anything else (several root fields in one request, `content(id:)`,
`layout`, `tags`, mutations) write the document yourself, with variables, and send it with the same client. You can
reuse `checkSelection` on selections you assemble.
