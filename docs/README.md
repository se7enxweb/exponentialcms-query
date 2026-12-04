# Documentation of @exponentialcms/query

**What this is.** The map of every page about `@exponentialcms/query`, the typed query builder for the GraphQL API of
Exponential, with reading paths for each kind of reader. **When to use it.** Start here.

Quick example:

```ts
import { nodeQuery } from '@exponentialcms/query';

const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ first: 10 }, 'name url');
const data = await client.request(q.document, q.variables);
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to this package** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples 01 to 06](../examples/README.md), [glossary.md](glossary.md) |
| **a framework developer** (static generators, SSR frameworks, loaders) | [walking-subtrees.md](walking-subtrees.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [caching.md](caching.md), [building-queries.md](building-queries.md), [testing.md](testing.md) |
| **operations** (the CMS side, capacity, incidents) | [performance.md](performance.md), [security.md](security.md), [troubleshooting.md](troubleshooting.md), [errors-and-retries.md](errors-and-retries.md), [authentication.md](authentication.md) |
| **a maintainer** of this package | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [building-queries.md](building-queries.md), [upgrading.md](upgrading.md) |

## All pages

### Guides

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour, step by step |
| [installation.md](installation.md) | npm, pnpm, Yarn, Bun, Deno; runtimes; module formats |
| [configuration.md](configuration.md) | every argument and option, with type, default and example |
| [authentication.md](authentication.md) | which credentials for which query |
| [errors-and-retries.md](errors-and-retries.md) | builder errors, walk errors, server codes, retries |
| [caching.md](caching.md) | cache tags of nodes, lists and searches; what to purge |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | server rendering, static builds, edge, browsers |
| [i18n.md](i18n.md) | language arguments and codes |
| [testing.md](testing.md) | the mock, fake clients, contract tests |
| [security.md](security.md) | variables, selections, least rights |
| [performance.md](performance.md) | costs, limits, sizing walks |

### Deep dives

| Page | What it covers |
|---|---|
| [building-queries.md](building-queries.md) | the exact documents, variables and answer shapes |
| [selections.md](selections.md) | what a selection may hold, reuse, naming styles |
| [pagination.md](pagination.md) | positions and cursors, `totalCount`, `pageInfo`, edge cases |
| [search.md](search.md) | text, filters, facets, a search page |
| [walking-subtrees.md](walking-subtrees.md) | the walk's checks, loaders, large trees |

### Reference

| Page | What it covers |
|---|---|
| [api-reference.md](api-reference.md) | every export, generated from TSDoc |
| [exponential-background.md](exponential-background.md) | the server: end point, keys, siteaccesses, content model, datatypes, cache tags, events, webhooks |
| [glossary.md](glossary.md) | terms |
| [troubleshooting.md](troubleshooting.md) | symptom, cause, fix |
| [faq.md](faq.md) | short answers |
| [upgrading.md](upgrading.md) | versions and deprecation policy |
| [maintainers.md](maintainers.md) | architecture, build, CI, adding things, releasing |

## Conventions of these pages

Every TypeScript block is compiled in CI against the built package. Short blocks use the ambient `client` (an
`ExponentialClient` of `@exponentialcms/client`), `request`, `url` and `revalidateTag` declared in `scripts/doc-globals.d.ts`.
