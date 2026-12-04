# 09: A content loader with collectChildren

**Shows:** `collectChildren(client, options)`, a loader that syncs a local store, and the failures that make a walk
throw (with hand-written `RequestClient`s that misbehave).

```bash
npm run build && npm run examples -- 09
```

A loader that deletes local copies of content "no longer on the CMS" must be sure it saw **everything**. A walk that
returned a part silently would delete live content. So `walkChildren` and `collectChildren` throw when:

| Situation | Message contains |
|---|---|
| the parent cannot be read (`children` is `null`) | `cannot be read` |
| a page lacks `nodes` or `pageInfo` | `no nodes or no pageInfo` |
| a node without a numeric `id` | `empty node` |
| the same content at the same place twice | `came twice` |
| `hasNextPage` is neither `true` nor `false` | `does not say` |
| `hasNextPage: true` without `endCursor` | `gave no cursor` |
| a cursor repeats | `repeated the cursor` |
| more than `maxPages` pages | `more than` |

`collectChildren` returns nothing when it throws.
