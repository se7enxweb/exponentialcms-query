# Pagination (deep dive)

**What this is.** Paging through lists and searches: `limit`/`offset`, cursors with `first`/`after`, `totalCount`,
`pageInfo`, limits and edge cases. **When to use it.** Any list longer than one page.

Quick example, cursor paging:

```ts
import { childrenQuery } from '@exponentialcms/query';

let after: string | undefined;
do {
  const q = childrenQuery(556, { first: 50, ...(after ? { after } : {}) }, 'name url', false);
  const { children } = await client.request<{ children: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { name: string }[] } }>(q.document, q.variables);
  after = children.pageInfo.hasNextPage && children.pageInfo.endCursor ? children.pageInfo.endCursor : undefined;
} while (after);
```

## Two styles on the same field

| | Position (`limit`, `offset`) | Cursor (`first`, `after`) |
|---|---|---|
| Good for | numbered pages: "page 3 of 7" | "load more", infinite scroll, walking everything |
| Stable when items are added | no: items shift between pages | yes, as long as the list before the cursor does not change |
| Jump to any page | yes | no |
| Needs `totalCount` | for the page count | no |

`first`/`after` win over `limit`/`offset` when both are given. Without either, a list returns 25 items
(`DefaultListLimit`); more than 100 (`MaxListLimit`) is lowered to 100 without an error.

## Numbered pages

```ts
import { childrenQuery } from '@exponentialcms/query';

const perPage = 20;
const pageNumber = 3;
const q = childrenQuery(556, { sortField: 'PUBLISHED', sortOrder: 'DESC', limit: perPage, offset: (pageNumber - 1) * perPage }, 'name url');
const { children } = await client.request<{ children: { totalCount: number; nodes: { name: string }[] } }>(q.document, q.variables);
const pages = Math.ceil(children.totalCount / perPage);
```

Validate `pageNumber` from a URL: a positive integer, and at most `pages`. A page past the end answers an empty list.

## pageInfo

Every list the builders write asks for `pageInfo { hasNextPage endCursor }`. The server also offers
`hasPreviousPage` and `startCursor`, and `edges { cursor node }`; select them in a hand-written document if you need
them.

| Field | Meaning |
|---|---|
| `hasNextPage` | there are items after this page |
| `endCursor` | the cursor of the last item of this page; `null` on an empty page |

## totalCount

`totalCount` counts every item of the list that the user may read, not only this page. It costs one count query on
the server. Pass `total: false` (the last argument of `children()` and `childrenQuery()`) when you do not show it. A
search always asks for it.

## Cursors

- A cursor is opaque. Do not build or parse one; pass back what `endCursor` gave.
- A cursor is the position of an item in the whole list. When items are added or removed before it, the next page
  may skip or repeat items. For a complete, duplicate-free read use `walkChildren`, which detects repeats.
- A cursor the server did not give is refused with `BAD_USER_INPUT`.
- Keep the other arguments (`classes`, `sortField`, `depth`) identical between pages; a cursor from another list
  means nothing.

## Sorting and stable pages

Sort by something unique or stable for paging: `PATH` or `NODE_ID` never tie. `PUBLISHED` or `NAME` can tie, and items
that tie may change order between requests. The walk sorts by `PATH` unless you say otherwise.

## Edge cases

| Case | Result |
|---|---|
| `limit: 0` or negative | the server's answer (`BAD_USER_INPUT` or its default); the builder does not check |
| `limit: 500` | lowered to 100 by the server |
| `offset` past the end | empty `nodes`, `hasNextPage: false` |
| `depth: 0` | refused by the server |
| a parent the user may not read | `node` is `null` (`nodeQuery`), or an empty list (`childrenQuery`) |
