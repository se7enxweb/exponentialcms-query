# Examples

**What this is.** Runnable programs covering every public export of `@exponentialcms/query`. Each runs against the
mock site in [`_mock/`](_mock/) (a small content tree that answers like the server), asserts its results, and runs in
CI. **When to use it.** Copy the one closest to your need.

Quick example, run them all:

```bash
npm ci && npm run build && npm run examples
```

One by number: `npm run examples -- 08`.

| # | Example | Shows |
|---|---|---|
| 01 | [quickstart](01-quickstart/) | `nodeQuery`, `.children()`, `document`, `variables` |
| 02 | [node-by](02-node-by/) | `NodeBy`: id, remote id, path, URL alias; `language`; a missing node |
| 03 | [node-with-children](03-node-with-children/) | `ListArgs`, `total`, immutability, unknown arguments |
| 04 | [children-query](04-children-query/) | `childrenQuery`, `limit`/`offset` |
| 05 | [cursor-pagination](05-cursor-pagination/) | `first`/`after`, `pageInfo` loop |
| 06 | [search](06-search/) | `searchQuery`, `SearchArgs`, facets, `engine`, empty search refused |
| 07 | [selections-and-variables](07-selections-and-variables/) | `checkSelection`, injection attempts as variables |
| 08 | [walk-children](08-walk-children/) | `walkChildren`, `WalkOptions`, `WalkedNode`, abort, option checks |
| 09 | [collect-children-loader](09-collect-children-loader/) | `collectChildren`, a syncing loader, every walk failure |
| 10 | [walk-document-custom-client](10-walk-document-custom-client/) | `walkDocument`, `RequestClient` over plain fetch |
| 11 | [typed-results-and-cache-tags](11-typed-results-and-cache-tags/) | `BuiltQuery<TData>`, `NodeQuery`, `SortField`, `SortOrder`, cache tags |

## Against a real site

The examples create `@exponentialcms/client` clients with `fetch: site.fetch`. Remove that option and set `url` to
your site; the assertions then need your content. The mock does not read selections (it returns every field) and
does not enforce policies or limits.
