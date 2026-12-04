# Getting started

**What this is.** A guided first hour with `@exponentialcms/query`: from installing it to typed node queries, lists,
pagination, search and walking a whole subtree. **When to use it.** You know TypeScript and want to read content
from an Exponential site without writing GraphQL documents by hand. Each step builds on the one before; stop when you
have what you need.

Quick example, the whole idea in six lines:

```ts
import { createClient } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';

const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
const q = nodeQuery({ urlAlias: 'news' }, 'name url').children({ first: 10 }, 'name url');
const data = await client.request(q.document, q.variables);
```

## What the package is

`@exponentialcms/query` **writes GraphQL documents**. It does not send them. Each builder returns
`{ document, variables }`; any GraphQL client sends them (`@exponentialcms/client`, `fetch`, Apollo, urql). The one
function that sends requests itself, `walkChildren`, takes your client as an argument.

Why use it instead of writing the text:

- **Values are always variables.** A URL alias or a search text from a visitor can never change the query.
- **The arguments are typed.** `sortField: 'PUBLISHD'` fails at compile time, not on the server.
- **The list shape is always right.** Every list asks for `pageInfo { hasNextPage endCursor }` and `nodes`, and
  `totalCount` when you want it.
- **Complete walks.** `walkChildren` reads a whole subtree and refuses to end silently on a broken page.

## Before you start

| You need | Why |
|---|---|
| Node.js 20+ (or Bun, Deno, a Worker, a browser) | the package is plain TypeScript with no dependencies |
| a GraphQL client | `@exponentialcms/client` is the natural choice; anything with `request(document, variables)` works |
| an Exponential 6 site with the GraphQL API on | see [exponential-background.md](exponential-background.md#switching-the-api-on) |

No site yet? The examples run against a mock: `npm run build && npm run examples` in this repository.

## Step 1: install

```bash
npm install @exponentialcms/client @exponentialcms/query
```

More package managers: [installation.md](installation.md).

## Step 2: one node

```ts
import { createClient } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';

const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });

const about = nodeQuery({ urlAlias: 'about' }, 'name url published');
console.log(about.document);
// query ExponentialNode($nodeUrlAlias: String) { node(urlAlias: $nodeUrlAlias) { name url published } }
console.log(about.variables);
// { nodeUrlAlias: 'about' }

const { node } = await client.request<{ node: { name: string; url: string } | null }>(about.document, about.variables);
```

`node` is `null` when the page does not exist **or the user may not read it**. That is not an error.

A node can be found by exactly one of `id` (the node id), `remoteId`, `path` or `urlAlias` (see
[building-queries.md](building-queries.md#finding-a-node)).

## Step 3: fields of a class

The selection is the text between the braces. Use inline fragments for the fields of a content class:

```ts
import { nodeQuery } from '@exponentialcms/query';

const article = nodeQuery(
  { urlAlias: 'fitness/ten-minutes-of-mobility' },
  'name ... on ng_article { title intro { html } image { alt variations(aliases: ["medium"]) { url width height } } }',
);
```

The selection is checked (balanced braces, no comments, no operation of its own) but **not** validated against the
schema: the server does that. See [selections.md](selections.md).

## Step 4: a list below the node

```ts
import { nodeQuery } from '@exponentialcms/query';

const news = nodeQuery({ urlAlias: 'news' }, 'name').children(
  { classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', limit: 10 },
  'name url published',
);
type News = {
  node: { name: string; children: { totalCount: number; pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { name: string; url: string }[] } } | null;
};
const data = await client.request<News>(news.document, news.variables);
console.log(`${data.node?.children.nodes.length} of ${data.node?.children.totalCount}`);
```

`children()` returns a **new** query; the one you called it on does not change.

## Step 5: a list by parent id

```ts
import { childrenQuery } from '@exponentialcms/query';

const sections = childrenQuery(2, { sortField: 'PRIORITY' }, 'name url', false); // false: no totalCount
```

## Step 6: the next page

```ts
import { childrenQuery } from '@exponentialcms/query';

const firstPage = childrenQuery(556, { first: 20 }, 'name url');
const page1 = await client.request<{ children: { pageInfo: { hasNextPage: boolean; endCursor: string | null } } }>(firstPage.document, firstPage.variables);
if (page1.children.pageInfo.hasNextPage && page1.children.pageInfo.endCursor) {
  const next = childrenQuery(556, { first: 20, after: page1.children.pageInfo.endCursor }, 'name url');
  await client.request(next.document, next.variables);
}
```

Details: [pagination.md](pagination.md).

## Step 7: search

```ts
import { searchQuery } from '@exponentialcms/query';

declare const visitorText: string; // straight from the search box: it becomes a variable
const found = searchQuery({ text: visitorText, classes: ['ng_article'], facets: ['class'], limit: 20 }, 'name url');
const { search } = await client.request<{ search: { totalCount: number; nodes: { name: string; url: string }[] } }>(found.document, found.variables);
```

Details: [search.md](search.md).

## Step 8: every page of a subtree

For a static build or a content loader:

```ts
import { collectChildren } from '@exponentialcms/query';

const pages = await collectChildren<{ name: string; urlAlias: string }>(client, {
  parentId: 2,
  depth: 10,
  selection: 'name urlAlias',
});
```

It throws when it cannot read to the end, so you never build a site from half the content. Details:
[walking-subtrees.md](walking-subtrees.md).

## Where next

| You want to | Read |
|---|---|
| every option | [configuration.md](configuration.md) |
| every export | [api-reference.md](api-reference.md) |
| build static sites or render at the edge | [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) |
| cache lists and searches correctly | [caching.md](caching.md) |
| keep queries cheap | [performance.md](performance.md) |
| test without a site | [testing.md](testing.md) |
| copy-paste programs | [examples/](../examples/README.md) |
