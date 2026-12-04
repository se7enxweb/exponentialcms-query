# Troubleshooting

**What this is.** Symptoms, causes and fixes for queries built with `@exponentialcms/query`. **When to use it.**
Something fails or returns less than expected.

Quick example, the first thing to look at: the document and the variables you actually send.

```ts
import { nodeQuery } from '@exponentialcms/query';

const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ first: 5 }, 'name');
console.log(q.document);
console.log(JSON.stringify(q.variables));
```

Paste both into the site's playground (Setup > GraphQL) to see the server's answer with your rights.

## Builder errors

| Message | Cause | Fix |
|---|---|---|
| `A node is found by exactly one of id, remoteId, path and urlAlias` | two keys, none, or a misspelled one (`urlalias`) | pass exactly one |
| `The selection has unbalanced braces` | a missing `}` | count the braces |
| `A selection may not hold a comment or an unclosed string` | a `#` or a lone `"` | remove it |
| `A selection is fields, not an operation` | the selection starts with `query`/`fragment` | pass only the fields |
| `Not an argument: x` | a key not in `ListArgs`/`SearchArgs`, often a typo or a spread of a bigger object | pass only the documented keys |
| `A search needs a text or a filter` | empty search box | show a prompt instead of searching |

## Empty or short answers

| Symptom | Cause | Fix |
|---|---|---|
| `node` is `null` | wrong alias (try without leading/trailing slashes), another siteaccess, hidden, or not readable by this user | try with an editor's key; check `siteaccess` |
| the list has 25 items | the default page size | `limit`/`first` up to 100, then page |
| the list has 100 though you asked 500 | the maximum page size | page with cursors or use `walkChildren` |
| items missing from a list | not readable by this user, hidden, or another class (`classes`) | check rights and `classes` |
| `depth: 2` returns no grandchildren | grandchildren of another class | `classes` filters every level |
| a translated name is in English | no translation in that language | select `language` to see what was read |
| search finds nothing | the search index is not up to date on the server, or the engine does not match partial words | ask the site to reindex; try whole words |

## Server errors

| Code | Cause | Fix |
|---|---|---|
| `VALIDATION` "Cannot query field" | a field of the selection does not exist for this type, or needs `... on <class>` | check the schema and naming style |
| `BAD_USER_INPUT` about a cursor | a cursor from another list or an old one | restart paging without `after` |
| `COMPLEXITY_LIMIT` | page size times selection is too big | smaller page or selection ([performance.md](performance.md)) |
| `PERSISTED_QUERY_REQUIRED` | the siteaccess runs only persisted queries anonymously | persist the documents, or sign in |
| `RATE_LIMITED` during a walk | anonymous walk of a large tree | a key |

## Walk errors

| Message | Cause | Fix |
|---|---|---|
| `node <id> cannot be read` | wrong id, or the user may not read it | check the id and the credentials |
| `content <id> came twice at the same place` | the tree changed during the walk (a node moved) | run the walk again |
| `the server repeated the cursor` / `gave no cursor` | a proxy or cache answered an old page, or a server bug | make sure nothing caches POSTs to `/api/graphql`; report it with the request id |
| `more than <n> pages` | the tree is larger than `maxPages` times `pageSize`, or the server loops | raise `maxPages` if the tree really is that large |
| `parentId is a node id` | `0`, a string, or `NaN` from parsing | pass a positive integer |
| an `AbortError` | your signal fired | raise the timeout |

## Types do not match the answer

The answer type you give a builder is not checked against the selection. Generate the class types with
`@exponentialcms/codegen` and derive answer types with `Pick<>` from them.
