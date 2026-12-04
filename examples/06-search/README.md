# 06: Search

**Shows:** `searchQuery(searchArgs, selection)`, every field of `SearchArgs`, facets, `engine`.

```bash
npm run build && npm run examples -- 06
```

| `SearchArgs` field | GraphQL type | Meaning |
|---|---|---|
| `text` | `String` | the search text |
| `classes` | `[String!]` | class identifiers |
| `subtree` | `[Int!]` | node ids the content must be at or below |
| `sections` | `[Int!]` | section ids |
| `publishedAfter`, `publishedBefore` | `String` | ISO 8601 |
| `facets` | `[String!]` | facet fields; when given, the answer has `facets { field values { value name count } }` |
| `limit`, `offset`, `first`, `after` | `Int`, `String` | paging, as for lists |
| `language` | `String` | the translation to read |

The answer always has `totalCount`, `engine` (which search engine answered), `pageInfo` and `nodes`. A search must have
a non-blank `text` or at least one filter (`classes`, `subtree`, `sections`, a date); otherwise `searchQuery` throws.
Which facet fields exist depends on the site's search engine. A search answer carries the cache tag `dq`.
