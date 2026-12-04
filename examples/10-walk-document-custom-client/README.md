# 10: walkDocument and your own client

**Shows:** `walkDocument(selection)` and `RequestClient`: the walk needs only an object with
`request(document, variables)`.

```bash
npm run build && npm run examples -- 10
```

`ExponentialClient` of `@exponentialcms/client` fits `RequestClient` as it is. So does a thin wrapper around `fetch`,
Apollo, urql or graphql-request. The wrapper must **throw** on GraphQL errors: the walk treats whatever `request`
returns as data.

`walkDocument(selection)` returns the exact document the walk sends. Store it as a persisted query if your site
accepts only persisted queries for the key that walks.
