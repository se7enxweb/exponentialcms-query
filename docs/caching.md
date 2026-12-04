# Caching and revalidation

**What this is.** How the answers of node queries, lists and searches are tagged by the server, how to cache them,
and what to purge when content changes. **When to use it.** Any front end that caches what these queries return.

Quick example, the cache tags of a list:

```ts
import { childrenQuery } from '@exponentialcms/query';

const q = childrenQuery(556, { first: 10 }, 'name url');
const result = await client.execute(q.document, q.variables);
result.cacheTags; // ['ez-all', 'pl556', 'c401', 'l868', ...]
```

`@exponentialcms/query` caches nothing and sends nothing. The **client** returns the cache tags of each answer
(`ClientResult.cacheTags` of `client.execute()`); you store answers under them and purge by event.

## The tags of each kind of query

| Query | Tags in the answer | Purged when |
|---|---|---|
| `nodeQuery` | `c<object>`, `ct<class>`, `s<section>`, `l<node>`, `pl<parent>`, `p<path nodes>` of the node | the node's object changes, moves, is hidden or removed |
| `.children()` / `childrenQuery`, `depth: 1` | the parent's `pl<parent>`, and each item's `c`/`l`/... tags | a child is published, moved in or out, hidden, removed |
| lists with `depth` above 1 | also `p<parent>` (the subtree tag) | anything changes anywhere in the subtree |
| `searchQuery` | `dq` and each hit's tags | **anything** (a search can find any content) |
| `walkChildren` | each page as a list | as lists |

An answer with more than 500 tags names `ez-all` only; it is then purged by every content change.

## Purging

The events of webhooks and subscriptions name the object, its nodes and their parents. `tagsForEvent()` of
`@exponentialcms/client` turns an event into `c<object> l<node> pl<parent> l<parent>`, which purges:

- the page of the changed content (`c`, `l`),
- every list directly below its parent (`pl<parent>`): a new child appears in the list of its parent,
- the parent's own page (`l<parent>`).

What it does **not** purge by itself:

| Cached answer | Why it is missed | Do |
|---|---|---|
| a search (`dq`) | an event does not name every search it affects | purge `dq` on every event, or cache searches briefly |
| a deep list (`depth` > 1) of a grandparent | the event names the direct parent only | the item's own tags (`c`, `l`) cover items already in the list; a **new** item deep below is missed: give deep lists a short lifetime, or purge `p<ancestor>` tags yourself |
| a relation shown on another page | events name the changed object, not who shows it | the page also carries the related object's `c` tag when the relation is in the answer; a newly added relation needs the referencing object's own publish |

```ts
import { createWebhookReceiver, tagsForEvent } from '@exponentialcms/client';

const receive = createWebhookReceiver({
  secret: process.env['EXPONENTIAL_WEBHOOK_SECRET'] ?? 'set-me',
  invalidate: (tags) => {
    for (const tag of tags) revalidateTag(tag);
    revalidateTag('dq'); // searches may change with any content
  },
});
void tagsForEvent; // the receiver computes the tags with it
```

## Lifetimes that work

| Query | Suggested lifetime with webhook purges | without purges |
|---|---|---|
| a node page | long (hours to days) | minutes |
| a list of children | long | minutes |
| a deep list | an hour | minutes |
| a search | minutes | a minute |

Always keep a fallback lifetime: a missed webhook must not mean stale forever.

## Static builds

A walk-based static build has no runtime cache: rebuild (or rebuild the affected pages) on webhook events. A
`publish` of a new item changes its parent's list: rebuild the parent's page too (`l<parent>` names it).

## Persisted queries

The documents of this package are stable (same arguments, same text), so they can be stored as persisted queries on
the server (`./console exp:graphql:persist`). The server then answers them from its response cache, which expires by
itself on every publish. Store one document per combination of argument **names** you use; values stay variables.
