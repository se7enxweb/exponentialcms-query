# 03: A node and the list below it

**Shows:** `NodeQuery.children(listArgs, selection, total?)`, every field of `ListArgs`, `totalCount` on and off, and
that builders are immutable.

```bash
npm run build && npm run examples -- 03
```

| `ListArgs` field | GraphQL type | Default on the server |
|---|---|---|
| `classes` | `[String!]` | every class |
| `sortField` | `ContentSortField` | the parent's sorting |
| `sortOrder` | `SortOrder` | `ASC` |
| `depth` | `Int` | `1` (the children) |
| `limit`, `offset` | `Int` | 25 items (at most 100) |
| `first`, `after` | `Int`, `String` | cursor pagination; win over `limit`/`offset` |
| `language` | `String` | the siteaccess's language |

The list always asks for `pageInfo { hasNextPage endCursor }` and `nodes { <your selection> }`, and `totalCount` unless
`total` is `false`.
