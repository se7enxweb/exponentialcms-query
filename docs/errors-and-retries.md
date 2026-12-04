# Errors and retries

**What this is.** Every error `@exponentialcms/query` throws, the server errors its queries can meet, and how retries
work. **When to use it.** Writing error handling around builders and walks.

Quick example:

```ts
import { ExponentialGraphQLError } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';

try {
  const q = nodeQuery({ urlAlias: 'news' }, 'name');      // may throw TypeError (a programming mistake)
  await client.request(q.document, q.variables);           // may throw client errors
} catch (error) {
  if (error instanceof TypeError) throw error;             // fix the code
  if (error instanceof ExponentialGraphQLError) console.error(error.codes);
}
```

## Three kinds of failure

| Kind | Thrown by | When | What to do |
|---|---|---|---|
| a builder's `TypeError` | `nodeQuery`, `NodeQuery`, `childrenQuery`, `searchQuery`, `checkSelection`, `walkDocument`, `walkChildren` (first step) | wrong arguments or selection | fix the code; never catch and continue |
| a walk's `Error` | `walkChildren`, `collectChildren` | the walk cannot reach the end | do not use a partial result for deletions; retry later |
| a client error | your client (`@exponentialcms/client`) | network, HTTP, GraphQL errors, rate limits | see the client's error guide |

## Builder errors

All synchronous `TypeError`s; the full list is in
[building-queries.md](building-queries.md#errors-the-builders-throw). `Not an argument` is thrown when `document` or
`variables` is read, not when the query is created.

## Walk errors

Plain `Error`s with messages starting `exponential:`; the full list is in
[walking-subtrees.md](walking-subtrees.md#why-it-throws). An abort throws the signal's reason.

## Server errors a query can meet

| Code | Typical cause with this package | Fix |
|---|---|---|
| `VALIDATION` | a field of your selection does not exist (typo, naming style, a class changed) | fix the selection; regenerate types |
| `PARSE` | a selection the checker let through but GraphQL cannot parse (`name ,, url` is fine; `name(` is not) | fix the selection |
| `BAD_USER_INPUT` | a cursor the server did not give, a wrong value (negative `limit`), an unknown image alias | fix the variables |
| `DEPTH_LIMIT` | a very deep selection (more than 12 levels in all) | flatten it |
| `COMPLEXITY_LIMIT` | page size times fields below it is over 1000 | smaller pages or selections |
| `PERSISTED_QUERY_REQUIRED` | the siteaccess accepts only persisted queries | persist the documents (they are stable) |
| `RATE_LIMITED` | many requests, e.g. a large walk anonymously | a key, or a slower walk |

A node that does not exist is **not** an error: `node` is `null`.

## Retries

The builders send nothing, so they never retry. `@exponentialcms/client` retries queries (all documents of this
package are queries) on network errors, timeouts, 502, 503, 504 and short rate limits, with backoff.

`walkChildren` retries nothing itself: a failed page request fails the walk. Each page request goes through your
client, which retries it. To resume a failed walk you start it again; the walk has no resume point, by design (a
partial walk plus a resumed walk is not a complete walk if the tree changed in between).
