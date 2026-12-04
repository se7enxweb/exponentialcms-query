# Search (deep dive)

**What this is.** Searching with `searchQuery`: text, filters, dates, facets, paging, the search engine, caching and
safety. **When to use it.** Search pages, filtered listings, faceted navigation.

Quick example:

```ts
import { searchQuery } from '@exponentialcms/query';

const q = searchQuery({ text: 'lentil soup', classes: ['ng_recipe'], facets: ['class'], limit: 10 }, 'name url');
const { search } = await client.request<{
  search: { totalCount: number; engine: string; facets?: { field: string; values: { value: string; name: string; count: number }[] }[]; nodes: { name: string; url: string }[] };
}>(q.document, q.variables);
```

## What is searched

The site's search engine answers: the built-in search, or Solr when the site runs ezfind. `engine` in the answer says
which. Results, ranking, stemming and which facet fields exist depend on that engine and its configuration, not on
this package. Content the user may not read is never in the results, and `totalCount` counts only what the user may
read.

## Text and filters

| Field | Effect |
|---|---|
| `text` | the words to find; any text is safe, it is a variable |
| `classes` | only these class identifiers |
| `subtree` | only content at or below these node ids |
| `sections` | only these section ids |
| `publishedAfter`, `publishedBefore` | publication date range, ISO 8601 |
| `language` | read the hits in this translation |

A search with only filters is a filtered listing across the whole site. A search with neither text nor filter would
list everything, so `searchQuery` refuses it (`TypeError`).

```ts
import { searchQuery } from '@exponentialcms/query';

// everything published in the first half of 2026 below the magazine
const halfYear = searchQuery({ subtree: [556], publishedAfter: '2026-01-01T00:00:00Z', publishedBefore: '2026-07-01T00:00:00Z', limit: 50 }, 'name published');
```

## Facets

`facets: ['class', 'year']` adds `facets { field values { value name count } }` to the answer: for each field, the
values found among all hits and how many hits have each. Use them for filter menus:

```ts
type Facet = { field: string; values: { value: string; name: string; count: number }[] };
function menu(facets: Facet[] | undefined, field: string): string[] {
  return (facets ?? []).find((f) => f.field === field)?.values.map((v) => `${v.name} (${v.count})`) ?? [];
}
```

The facet fields a site offers depend on its engine; an unknown one gives no values or an error, as the engine
decides.

## Paging

The same as lists: `limit`/`offset` or `first`/`after`, at most 100 per page. See [pagination.md](pagination.md).

## A search page, end to end

```ts
import { searchQuery } from '@exponentialcms/query';

export async function searchPage(incoming: Request): Promise<Response> {
  const params = new URL(incoming.url).searchParams;
  const text = (params.get('q') ?? '').slice(0, 200);
  if (!text.trim()) return new Response('Type something to search for', { status: 200 });
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const q = searchQuery({ text, classes: ['ng_article', 'ng_recipe'], limit: 10, offset: (page - 1) * 10 }, 'name url');
  const { search } = await client.request<{ search: { totalCount: number; nodes: { name: string; url: string }[] } }>(q.document, q.variables, { signal: incoming.signal });
  return Response.json(search, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
```

## Caching searches

A search answer carries the cache tag `dq`: any content change can change what a search finds, so a precise purge is
impossible. Give search pages a short lifetime, or purge `dq` on every content event. See [caching.md](caching.md).

## Limits

Searches count toward the complexity limit like lists (the page size times the fields below). Keep the selection of
hits small: a search page usually needs `name url` and a teaser.
