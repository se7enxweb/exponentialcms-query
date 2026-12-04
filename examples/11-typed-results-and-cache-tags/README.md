# 11: Typed results and cache tags

**Shows:** `BuiltQuery<TData>` and its `__data` type slot, `NodeQuery` as a class, `SortField` and `SortOrder` for
validating sort parameters, and the cache tags of a list through `client.execute()`.

```bash
npm run build && npm run examples -- 11
```

- `__data` never exists at run time; it only carries the type: `client.request<NonNullable<typeof q.__data>>(...)`.
- Validate sort input against the `SortField` values before passing it on; the server refuses an unknown enum value
  with `VALIDATION`.
- A list answer is tagged `pl<parent>` (and `p<parent>` when `depth` is above 1): purge it when a child is added,
  moved or removed.
