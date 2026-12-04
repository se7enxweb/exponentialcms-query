# 04: A list by parent id

**Shows:** `childrenQuery(parentId, listArgs, selection, total?)`, a page by `limit`/`offset`.

```bash
npm run build && npm run examples -- 04
```

Use `childrenQuery` when you know the parent's node id and do not need the parent's own fields. Use
`nodeQuery(...).children(...)` when you find the parent by alias or need its fields: it is still one request.
