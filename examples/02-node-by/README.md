# 02: Finding a node

**Shows:** `NodeBy` (`id`, `remoteId`, `path`, `urlAlias`), the `language` argument of `nodeQuery()`, a missing node,
and the `TypeError` for a wrong key.

```bash
npm run build && npm run examples -- 02
```

| Key | Variable type | Example | Notes |
|---|---|---|---|
| `id` | `Int` | `{ id: 868 }` | the **node** (location) id, not the object id |
| `remoteId` | `String` | `{ remoteId: 'a1b2...' }` | the remote id of the location |
| `path` | `String` | `{ path: '/1/2/556/868/' }` | the path string |
| `urlAlias` | `String` | `{ urlAlias: 'fitness/ten-minutes-of-mobility' }` | `''` or `'/'` is the siteaccess's root |

A node that does not exist **or that the user may not read** answers `null`, not an error.
