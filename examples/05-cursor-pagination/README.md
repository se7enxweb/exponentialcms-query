# 05: Cursor pagination

**Shows:** `first` and `after` in `ListArgs`, reading `pageInfo { hasNextPage endCursor }`, a loop to the end.

```bash
npm run build && npm run examples -- 05
```

- `first`/`after` win over `limit`/`offset` when both are given.
- A cursor is the position of an item in the whole list. It stays valid while the list does not change; a cursor the
  server did not give is refused with `BAD_USER_INPUT`.
- At most 100 items per page (`MaxListLimit`).
- For loaders that must see **every** item, use `walkChildren()` (example 08): it refuses to end silently on a broken
  page.
