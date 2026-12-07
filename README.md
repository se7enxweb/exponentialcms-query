# @exponentialcms/query

[![CI](https://github.com/se7enxweb/exponentialcms-query/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-query/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

A typed query builder for the GraphQL API of [Exponential](https://github.com/se7enxweb/exponential), the maintained
PHP CMS. It writes the documents for a node, its children and subtree, and searches with filters and facets, always
with **variables**, so a value from a visitor (a URL alias, a search text) can never change the query. It walks whole
subtrees page by page for static builds and content loaders, and refuses to end a walk quietly. No runtime
dependency; works with any GraphQL client.

> Status: 1.0.0, not published to npm yet. Install from GitHub until then (see [installation](docs/installation.md)).

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## 30-second quick start

```bash
npm install @exponentialcms/query @exponentialcms/client
```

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

## Features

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
- **Any client**: `ExponentialClient` or anything with `request(document, variables)`.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| Bun, Deno 2, Workers, edge functions, browsers | current versions | no (no runtime APIs used) |
| TypeScript | 5.x (built with 5.9, `strict`, `exactOptionalPropertyTypes`) | yes |
| Module formats | ESM and CommonJS, both typed | yes |
| Exponential | 6.0 and later, GraphQL API on | contract tests against the `edge` demo image |
| Clients | `@exponentialcms/client` 1.x, or any `RequestClient` | the examples use `@exponentialcms/client` |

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

## Development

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
