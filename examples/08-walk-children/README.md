# 08: Walking a subtree

**Shows:** `walkChildren(client, options)`, every field of `WalkOptions`, `WalkedNode`, stopping with a signal, and
the up-front checks.

```bash
npm run build && npm run examples -- 08
```

| `WalkOptions` field | Default | |
|---|---|---|
| `parentId` | (required) | the node the content is below; a positive integer |
| `selection` | (required) | your fields; `id remoteId modified location { id }` are added |
| `classes` | every class | |
| `depth` | `1` | a positive integer |
| `pageSize` | `100` | items per request (the server's maximum is 100) |
| `language` | the siteaccess's | |
| `sortField`, `sortOrder` | `PATH`, `ASC` | a stable order matters for cursors |
| `maxPages` | `10000` | more pages throws |
| `signal` | none | checked before each request; throws the signal's reason |

The walk throws instead of ending early when a page is broken. See example 09 and
[docs/walking-subtrees.md](../../docs/walking-subtrees.md).
