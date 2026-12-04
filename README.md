# @exponentialcms/query

A typed query builder for the GraphQL API of [Exponential](https://github.com/se7enxweb/exponential). It writes the
query documents with **variables**, so a value from a visitor (a URL alias, a search text) can never change the
query. Selections are yours, checked for balanced braces. No dependency.

> Status: 1.0.0, not published yet.

```ts
import { createClient } from '@exponentialcms/client';
import { nodeQuery, childrenQuery, searchQuery } from '@exponentialcms/query';

const client = createClient({ url: 'https://www.example.com' });

const news = nodeQuery({ urlAlias: 'news' }, 'name url')
  .children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url ... on ng_article { title }');
const data = await client.request(news.document, news.variables);

const subtree = childrenQuery(556, { depth: 3, limit: 50 }, 'id name classIdentifier');
const found = searchQuery({ text: 'mobility', classes: ['ng_article'], facets: ['class', 'year'], limit: 20 }, 'name url');
```

| Builder | Root query |
|---|---|
| `nodeQuery(by, selection, language?)` with `.children(args, selection, total?)` | `node(id \| remoteId \| path \| urlAlias)` and its `children` |
| `childrenQuery(parentId, args, selection, total?)` | `children(parentId, ...)` |
| `searchQuery(args, selection)` | `search(text, classes, subtree, sections, publishedAfter, publishedBefore, facets, ...)` |

List arguments: `classes`, `sortField` (`PATH`, `PUBLISHED`, `MODIFIED`, `SECTION`, `DEPTH`, `CLASS_IDENTIFIER`,
`CLASS_NAME`, `PRIORITY`, `NAME`, `NODE_ID`), `sortOrder`, `depth` (1: the children), `limit`/`offset` or
`first`/`after` (cursors), `language`. Lists answer `totalCount` (leave it out with `total: false`, it costs a
count), `pageInfo { hasNextPage endCursor }` and `nodes`.

With `@exponentialcms/codegen`, give the answer its type: `client.request<{ node: Pick<ng_article, 'name'> }>(...)`.

## Walking a subtree

`walkChildren(client, options)` reads every content below a node, page by page with cursors, for content loaders
(Gatsby, Eleventy, VitePress, Docusaurus, Astro). `collectChildren()` returns them as one array.

```ts
import { walkChildren } from '@exponentialcms/query';

for await (const node of walkChildren(client, { parentId: 556, depth: 3, classes: ['ng_article'], selection: 'name url' })) {
  console.log(node.location?.id, node.name);
}
```

Each node carries `id`, `remoteId`, `modified` and `location { id }` besides the selection. A walk that cannot reach
the end (a page without a cursor, a repeated cursor, more than `maxPages` pages) **throws**: a loader then knows it saw
only a part and must not delete what it did not see. A page without `pageInfo`, an empty node, a
content repeated at the same place, or a `maxPages`/`depth` that is not a positive integer throws as well. A tree
that changes during the walk can still move a node past the cursor; walk again later rather than delete on doubt.
`signal` stops the walk before the next request.

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
