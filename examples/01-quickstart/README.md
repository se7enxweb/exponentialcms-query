# 01: Quick start

Builds a query for a node by its URL alias and its two newest articles, and runs it with `@exponentialcms/client`.

**Shows:** `nodeQuery()`, `NodeQuery.children()`, `document` and `variables`.

```bash
npm run build && npm run examples -- 01
```

What to look at:

- The builder returns `{ document, variables }`. Pass both to any GraphQL client.
- The URL alias is a **variable** (`$nodeUrlAlias`), never pasted into the text, so a visitor's input cannot change
  the query.
- The selection (`'name url'`) is yours: any fields of the schema, including inline fragments.

To ask a real site, remove `fetch: site.fetch` and set `url`.
