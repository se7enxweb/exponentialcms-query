# Performance

**What this is.** What makes the queries of this package cheap or expensive on the server, the limits that apply,
and how to size pages and walks. **When to use it.** Slow pages, `COMPLEXITY_LIMIT` errors, long builds, rate limits.

Quick example, a cheap list: small page, no `totalCount`, a small selection.

```ts
import { childrenQuery } from '@exponentialcms/query';

const cheap = childrenQuery(556, { first: 10, sortField: 'PUBLISHED', sortOrder: 'DESC' }, 'name url', false);
```

## Costs on the server

| Part of a query | Cost |
|---|---|
| a node by id or remote id | cheapest lookup |
| a node by URL alias | one alias lookup |
| a list | one subtree fetch with the items' fields; batched loading of relations (50 items with images and owners cost about 11 SQL statements) |
| `totalCount` | one count query; leave it out with `total: false` when you do not show it |
| `depth` above 1 | a larger subtree fetch |
| a search | the search engine's cost, plus loading the hits |
| facets | the engine's facet computation |

The client side costs nearly nothing: building a document is string work on a few hundred bytes.

## Limits

| Limit | Default | Error |
|---|---|---|
| items per page (`limit`, `first`) | 25 default, 100 maximum (larger is lowered) | none: silently lowered |
| depth of the selection | 12 levels | `DEPTH_LIMIT` |
| complexity | 1000: every field counts 1; a list counts its page size times the fields below it | `COMPLEXITY_LIMIT` |
| query length | 100 000 bytes | `BAD_USER_INPUT` |
| anonymous rate | 120 requests per minute per IP address | `RATE_LIMITED` |
| key or user rate | 600 per minute | `RATE_LIMITED` |

Complexity in practice: `nodeQuery(...).children({ first: 100 }, '<9 fields>')` is about 100 x 9 = 900 plus the
node's fields: close to the limit. A list inside a list multiplies: 20 items with 20 children each is 400 times the
inner fields. Keep nested lists small.

## Checklist

1. **One request per page**: the node and its list in one `nodeQuery(...).children(...)`.
2. **Select what you render.** No `body` in a teaser list.
3. **`total: false`** when you do not show a count.
4. **Page sizes that match the page**: 10 to 25 for listings, 100 only for walks.
5. **Persist the documents** of public pages (they are stable) and send them with `client.persisted()`: answered from
   the server's response cache in about a millisecond.
6. **Cache** by the answers' cache tags ([caching.md](caching.md)).
7. **Walk with a key**: the anonymous rate limit stops a walk of more than about 12 000 items per minute.
8. **Sort by `PATH`** (or another indexed, unique order) for walks.

## Sizing walks

| Items | `pageSize` | Requests | Notes |
|---|---|---|---|
| 1 000 | 100 | 10 | seconds |
| 50 000 | 100 | 500 | minutes; use a key; set `maxPages` around 600 |
| 500 000 | 100 | 5 000 | consider walking subtrees in parallel (one walk per section) with a shared rate budget |

`walkChildren` sends one page at a time (each page needs the previous cursor). To go faster, walk several subtrees
at once, each with its own `walkChildren`, and stay under your rate limit.
