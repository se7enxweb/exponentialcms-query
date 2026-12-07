# @exponentialcms/query

[![CI](https://github.com/se7enxweb/exponentialcms-query/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-query/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

A typed query builder for the GraphQL API of [Exponential](https://github.com/se7enxweb/exponential), the maintained
PHP CMS. It writes the documents for a node, its children and subtree, and searches with filters and facets, always
with **variables**, so a value from a visitor (a URL alias, a search text) can never change the query. It walks whole
subtrees page by page for static builds and content loaders, and refuses to end a walk quietly. No runtime
dependency; works with any GraphQL client. For developers of sites, apps and static builds on top of Exponential.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## Install

> Not on npm yet: until the first release, install from GitHub with
> `npm i github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-client`
> (see [installation](docs/installation.md)).

```bash
npm i @exponentialcms/query
```

No dependencies and no peer dependencies. To send the queries you need a GraphQL client; the examples use
`@exponentialcms/client` 1.x (`npm i @exponentialcms/client`), but anything with a `request(document, variables)`
method works (`RequestClient`).

The server needs Exponential 6.0.15 or later (main) with the GraphQL API switched on in the siteaccess
(`./console exp:graphql:enable --siteaccess=site --apply`, or Setup > GraphQL in the administration).

## Quick start

```ts
import { createClient } from '@exponentialcms/client';
import { collectChildren, nodeQuery, searchQuery } from '@exponentialcms/query';

const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });

// a node and its ten newest articles, in one request
const news = nodeQuery({ urlAlias: 'news' }, 'name url')
  .children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url ... on ng_article { title }');
const page = await client.request(news.document, news.variables);

// a search with facets
const found = searchQuery({ text: 'mobility', classes: ['ng_article'], facets: ['class', 'year'], limit: 20 }, 'name url');
const results = await client.request(found.document, found.variables);

// every page below the root, for a static build (throws rather than return a part)
const all = await collectChildren(client, { parentId: 2, depth: 10, selection: 'name urlAlias' });
```

No site at hand? `npm run build && npm run examples` runs 11 examples against a mock site.

What it does:

- **`nodeQuery`** by node id, remote id, path or URL alias, in a language, with an optional list below it in the same
  request (`.children()`).
- **`childrenQuery`** by parent id: classes, sorting, depth, `limit`/`offset` or cursors, language, `totalCount` on or
  off.
- **`searchQuery`**: text, classes, subtrees, sections, date range, facets, paging; an empty search is refused.
- **Variables, never values in the text**; typed arguments; unknown arguments refused.
- **`checkSelection`**: selections cannot break out of their braces.
- **`walkChildren` / `collectChildren`**: every content below a node with cursors; every node carries `id`,
  `remoteId`, `modified` and `location { id }`; a walk that cannot reach its end throws; `maxPages` and `AbortSignal`.
- **Stable documents** with fixed operation names, ready to store as persisted queries.

## API reference

Every export, with its signature and an example, is in **[docs/api-reference.md](docs/api-reference.md)** (generated
from the TSDoc of the source by `npm run docs:api`). The main exports:

| Export | What it is |
|---|---|
| `nodeQuery(by, selection, language?)`, `NodeQuery` | one node by `id`, `remoteId`, `path` or `urlAlias`; `.children()` adds a list below it |
| `childrenQuery(parentId, listArgs, selection, total?)` | the children or subtree of a node |
| `searchQuery(searchArgs, selection)` | a search with filters, facets and paging |
| `checkSelection(selection)` | checks a selection (fields only, balanced braces) |
| `walkChildren(client, options)`, `collectChildren(client, options)` | a whole subtree, page by page |
| `walkDocument(selection)` | the document a walk sends, for persisted queries |
| `BuiltQuery`, `ListArgs`, `SearchArgs`, `NodeBy`, `WalkOptions`, `WalkedNode`, `RequestClient` | the types |

## Configuration

The builders take arguments, not a configuration; every argument is in [docs/configuration.md](docs/configuration.md).
The options of a walk (`WalkOptions`):

| Option | Type | Default | Meaning |
|---|---|---|---|
| `parentId` | `number` | required | the node the content is below |
| `selection` | `string` | required | the fields of each content (`id`, `remoteId`, `modified`, `location { id }` are always read) |
| `classes` | `string[]` | all | class identifiers |
| `depth` | `number` | `1` | 1: the children; more: the subtree that deep |
| `pageSize` | `number` | `100` | nodes per request |
| `language` | `string` | the siteaccess's | a language code such as `eng-US` |
| `sortField` / `sortOrder` | `SortField` / `SortOrder` | `PATH` / `ASC` | the order of the walk |
| `maxPages` | `number` | `10000` | a walk of more pages throws |
| `signal` | `AbortSignal` | none | checked before each request; an abort throws its reason |

## Errors

The package has no error classes of its own; the client's errors (network, HTTP, GraphQL, rate limits) pass through
unchanged. Details: [docs/errors-and-retries.md](docs/errors-and-retries.md).

| Error | Thrown by | When |
|---|---|---|
| `TypeError` | `nodeQuery`, `NodeQuery`, `childrenQuery`, `searchQuery`, `checkSelection`, `walkDocument`, `walkChildren` (first step) | wrong arguments or a selection that is not fields (`Not an argument: ...`, `A search needs a text or a filter`, `The selection has unbalanced braces` ...): a programming mistake |
| `Error` (message starts `exponential:`) | `walkChildren`, `collectChildren` | the walk cannot reach its end: the node cannot be read, a page has no `pageInfo`, a cursor repeats, content comes twice, more than `maxPages` pages |
| the signal's reason (`AbortError`, `TimeoutError`) | `walkChildren`, `collectChildren` | the `signal` aborted |
| your client's errors | your client | see [the client's error guide](https://github.com/se7enxweb/exponentialcms-client/blob/main/docs/errors-and-retries.md) |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 | yes | yes (unit tests, examples, docs) |
| Bun | yes (current) | yes (runtime cases over HTTP) |
| Deno 2 | yes | yes (runtime cases over HTTP) |
| Cloudflare Workers (workerd) | yes | yes (runtime cases over HTTP) |
| Vercel and Netlify edge functions, Deno Deploy | yes | not tested in CI (no runtime API is used besides `AbortSignal`; expected to work like workerd and Deno) |
| Browsers (current) | yes | not tested in CI (no runtime API is used besides `AbortSignal`) |
| TypeScript | 5.x (built with 5.9, `strict`, `exactOptionalPropertyTypes`) | yes |
| Module formats | ESM and CommonJS, both typed | yes (publint, Are the types wrong?) |
| Exponential | 6.0.15 or later (main), GraphQL API on | contract tests against the demo image |
| Clients | `@exponentialcms/client` 1.x, or any `RequestClient` | yes (the runtime cases use a plain `fetch` client, the examples `@exponentialcms/client`) |

## Security

- Values from visitors go into builder **arguments** (they become typed variables), never into **selections**
  (selections are code). `checkSelection` stops a selection from breaking out of its braces, nothing more.
- The package holds no keys or tokens and makes no request itself: authentication is your client's. A personal API
  key (`expk_...`) stays on the server (build steps, SSR, routes); a browser bundle uses anonymous reads or a public
  read key only.
- A loader that deletes what it did not see must use `walkChildren`/`collectChildren`, which throw instead of
  returning part of a subtree.

The full model: [docs/security.md](docs/security.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): sends the queries, with cache tags,
  retries and typed errors.
- [@exponentialcms/write](https://github.com/se7enxweb/exponentialcms-write): the mutations.
- [@exponentialcms/codegen](https://github.com/se7enxweb/exponentialcms-codegen): types for your content classes.
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext) and
  [@exponentialcms/datatypes](https://github.com/se7enxweb/exponentialcms-datatypes): render what a query read.

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | the first hour |
| [Installation](docs/installation.md) | package managers and runtimes |
| [Configuration](docs/configuration.md) | every argument and option |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Building queries](docs/building-queries.md), [Selections](docs/selections.md), [Pagination](docs/pagination.md), [Search](docs/search.md), [Walking subtrees](docs/walking-subtrees.md) | deep dives |
| [Authentication](docs/authentication.md), [Errors and retries](docs/errors-and-retries.md), [Caching](docs/caching.md) | guides |
| [SSR, SSG and the edge](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md), [Testing](docs/testing.md) | guides |
| [Security](docs/security.md), [Performance](docs/performance.md) | guides |
| [Exponential background](docs/exponential-background.md) | the server this talks to |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | help |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 11 runnable programs |

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
EXPONENTIAL_CONTRACT_URL=https://demo.example.com npm run test:contract   # a demo or test site, never production
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
