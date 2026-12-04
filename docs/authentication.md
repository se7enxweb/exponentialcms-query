# Authentication

**What this is.** How the queries of `@exponentialcms/query` are signed in. **When to use it.** Reading anything the
role *Anonymous* may not read, or walking large trees.

Quick example: the query builder never signs in; the client you send its documents with does.

```ts
import { apiKey, createClient } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';

const server = createClient({ url: 'https://www.example.com', auth: apiKey(process.env['EXPONENTIAL_API_KEY'] ?? 'expk_missing') });
const q = nodeQuery({ urlAlias: 'internal/handbook' }, 'name');
await server.request(q.document, q.variables);
```

## Who decides what a query sees

Every query runs as a user: anonymous, the owner of an API key, or the user of an OAuth token. The server applies that
user's policies to every node, list item and search hit:

| Situation | What the query answers |
|---|---|
| the user may not read the node | `node: null` |
| some children are not readable | they are left out; `totalCount` counts only readable ones |
| a search hit is not readable | it is not in the results |
| a walk's parent is not readable | `walkChildren` throws `node <id> cannot be read` |

So the same query gives different answers to different users. Cache by user rights, or only cache anonymous answers
(see [caching.md](caching.md)).

## Which credential where

| Where | Use (in `@exponentialcms/client`) |
|---|---|
| a browser, public pages | `anonymous()` (the default) |
| a browser, a signed-in visitor | `bearerToken()` with the visitor's token |
| a server rendering public pages | `anonymous()`, or a key whose owner has only the anonymous policies |
| a static build or a walk of a large tree | `apiKey()` with `graphql:read` (a higher rate limit than anonymous) |
| an editor tool that shows drafts | `bearerToken()` of the editor |

A key's owner should have exactly the read policies of what the build should publish. A key of an administrator in a
static build publishes everything the administrator can see, hidden and internal content included.

## Scopes

Queries need `graphql:read` on a personal API key. This package writes no mutations, so `graphql:write` is never
needed for it.

## Other clients

With a client of your own (`RequestClient`), add the header yourself: `Authorization: Bearer <key or token>`. Never
put a key in the address: the server refuses it.

Full details: the authentication guide of `@exponentialcms/client`, and
[exponential-background.md](exponential-background.md#signing-in-anonymous-keys-tokens).
