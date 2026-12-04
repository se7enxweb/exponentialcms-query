# Configuration reference

**What this is.** Every argument and option of every function of `@exponentialcms/query`, with type, default and an
example. **When to use it.** Whenever you pass an option and want to know exactly what it becomes in the document.

Quick example, a query that uses most of them:

```ts
import { nodeQuery } from '@exponentialcms/query';

const q = nodeQuery({ urlAlias: 'news' }, 'name', 'ger-DE').children(
  { classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', depth: 2, first: 10, language: 'ger-DE' },
  'name url',
  true,
);
```

The package has no global configuration, reads no environment variable and keeps no state. Everything is an argument.

## `nodeQuery(by, selection, language?)` and `new NodeQuery(by, selection, language?)`

| Argument | Type | Default | Becomes |
|---|---|---|---|
| `by` | `NodeBy`: `{ id: number }` \| `{ remoteId: string }` \| `{ path: string }` \| `{ urlAlias: string }` | (required) | `node(id: $nodeId)` (`Int`), or `remoteId`/`path`/`urlAlias` (`String`) |
| `selection` | `string` | (required) | the fields of `node { ... }`; checked by `checkSelection` |
| `language` | `string` | none: the siteaccess's choice | `language: $nodeLanguage` (`String`) |

Throws `TypeError` at once when `by` has not exactly one of the four keys, or the selection is refused.

```ts
import { nodeQuery } from '@exponentialcms/query';

nodeQuery({ id: 868 }, 'name');
nodeQuery({ remoteId: '8f2c1d' }, 'name');
nodeQuery({ path: '/1/2/556/868/' }, 'name');
nodeQuery({ urlAlias: '' }, 'name');            // the root of the siteaccess
nodeQuery({ urlAlias: 'about' }, 'name', 'ger-DE');
```

## `NodeQuery.children(listArgs, selection, total?)`

| Argument | Type | Default | Becomes |
|---|---|---|---|
| `listArgs` | `ListArgs` | (required; `{}` for none) | arguments of `children(...)`, variables prefixed `list` |
| `selection` | `string` | (required) | the fields of `nodes { ... }` |
| `total` | `boolean` | `true` | `totalCount` in the list |

Returns a new `NodeQuery`; the original is unchanged. Calling `children()` again on the result replaces the list
(only one list per node query). The selection is checked at once; the list arguments when `document` or `variables`
is read.

## `childrenQuery(parentId, listArgs, selection, total?)`

| Argument | Type | Default | Becomes |
|---|---|---|---|
| `parentId` | `number` | (required) | `children(parentId: $listParentId)` (`Int!`) |
| `listArgs` | `ListArgs` | (required; `{}` for none) | further arguments, prefixed `list` |
| `selection` | `string` | (required) | the fields of `nodes { ... }` |
| `total` | `boolean` | `true` | `totalCount` |

## `ListArgs`

| Field | Type | GraphQL type | Server default | Example |
|---|---|---|---|---|
| `classes` | `string[]` | `[String!]` | every class | `['ng_article', 'ng_recipe']` |
| `sortField` | `SortField` | `ContentSortField` | the parent's sorting | `'PUBLISHED'` |
| `sortOrder` | `SortOrder` | `SortOrder` | `ASC` | `'DESC'` |
| `depth` | `number` | `Int` | `1` (the children) | `3` |
| `limit` | `number` | `Int` | 25 (`DefaultListLimit`), at most 100 | `10` |
| `offset` | `number` | `Int` | `0` | `20` |
| `first` | `number` | `Int` | none; wins over `limit` | `20` |
| `after` | `string` | `String` | none; a cursor from `pageInfo.endCursor` | `'ZXhwOjE5'` |
| `language` | `string` | `String` | the siteaccess's | `'ger-DE'` |

- A field whose value is `undefined` is left out (no variable, no argument).
- A key that is not one of these throws `TypeError: Not an argument: <key>` when the query is built.
- The builder does not check values (a negative `limit`, a `depth` of 0): the server does, with `BAD_USER_INPUT`.

`SortField`: `PATH`, `PUBLISHED`, `MODIFIED`, `SECTION`, `DEPTH`, `CLASS_IDENTIFIER`, `CLASS_NAME`, `PRIORITY`,
`NAME`, `NODE_ID`. `SortOrder`: `ASC`, `DESC`.

## `searchQuery(searchArgs, selection)`

| Argument | Type | Default | Becomes |
|---|---|---|---|
| `searchArgs` | `SearchArgs` | (required) | arguments of `search(...)`, variables prefixed `search` |
| `selection` | `string` | (required) | the fields of `nodes { ... }` |

Throws `TypeError: A search needs a text or a filter` unless `text` has a non-blank value or one of `classes`,
`subtree`, `sections` (non-empty), `publishedAfter`, `publishedBefore` is given.

## `SearchArgs`

| Field | Type | GraphQL type | Example |
|---|---|---|---|
| `text` | `string` | `String` | `'mobility'` |
| `classes` | `string[]` | `[String!]` | `['ng_article']` |
| `subtree` | `number[]` | `[Int!]` | `[556, 557]` (node ids) |
| `sections` | `number[]` | `[Int!]` | `[1]` |
| `publishedAfter` | `string` (ISO 8601) | `String` | `'2026-01-01T00:00:00Z'` |
| `publishedBefore` | `string` (ISO 8601) | `String` | `'2026-07-01T00:00:00Z'` |
| `facets` | `string[]` | `[String!]` | `['class', 'year']`; adds `facets { field values { value name count } }` |
| `limit`, `offset` | `number` | `Int` | `20`, `40` |
| `first`, `after` | `number`, `string` | `Int`, `String` | cursors |
| `language` | `string` | `String` | `'ger-DE'` |

## `checkSelection(selection)`

| Argument | Type | |
|---|---|---|
| `selection` | `string` | fields; returned trimmed, or a `TypeError` |

## `walkChildren(client, options)` and `collectChildren(client, options)`

| Argument | Type | |
|---|---|---|
| `client` | `RequestClient` | anything with `request(document, variables): Promise<data>` that throws on errors |
| `options` | `WalkOptions` | below |

## `WalkOptions`

| Field | Type | Default | Checked | Becomes |
|---|---|---|---|---|
| `parentId` | `number` | (required) | positive integer | `$parentId: Int!` |
| `selection` | `string` | (required) | `checkSelection` | added after `id remoteId modified location { id }` |
| `classes` | `string[]` | every class | | `$classes` (only when given) |
| `depth` | `number` | `1` | positive integer | `$depth` |
| `pageSize` | `number` | `100` | positive integer | `$first` |
| `language` | `string` | the siteaccess's | | `$language` (only when non-empty) |
| `sortField` | `SortField` | `'PATH'` | | `$sortField` |
| `sortOrder` | `SortOrder` | `'ASC'` | | `$sortOrder` |
| `maxPages` | `number` | `10000` | positive integer | a limit of the walk, not sent |
| `signal` | `AbortSignal` | none | | checked before each request; not sent |

The option checks run at the walk's first step (the first `next()`, or the first iteration of `for await`), not when
`walkChildren()` is called.

```ts
import { collectChildren } from '@exponentialcms/query';

const all = await collectChildren(client, {
  parentId: 2,
  selection: 'name urlAlias',
  depth: 6,
  pageSize: 50,
  maxPages: 2_000,
  signal: AbortSignal.timeout(120_000),
});
```

## `walkDocument(selection)`

| Argument | Type | |
|---|---|---|
| `selection` | `string` | the fields of each node; checked |

## Variable names

Builders name variables after the argument with a prefix, so a node query with a list has no clashes:

| Builder | Prefix | Examples |
|---|---|---|
| node part of `nodeQuery` | `node` | `$nodeId`, `$nodeUrlAlias`, `$nodeLanguage` |
| list of `.children()` and `childrenQuery` | `list` | `$listParentId`, `$listClasses`, `$listFirst` |
| `searchQuery` | `search` | `$searchText`, `$searchFacets` |
| `walkChildren` | none | `$parentId`, `$first`, `$after` |

Operation names: `ExponentialNode`, `ExponentialChildren`, `ExponentialSearch`, `ExponentialWalkChildren`. They show
up in the server's logs and in middleware (`context.operationName`).
