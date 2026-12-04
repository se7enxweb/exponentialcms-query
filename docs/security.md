# Security

**What this is.** The security model of `@exponentialcms/query`: what it protects against, what it cannot, and the
rules for your code. **When to use it.** Before production, and when reviewing code that builds queries.

Quick example, the one rule: values from visitors go into builder **arguments** (variables), never into
**selections** (code).

```ts
import { searchQuery } from '@exponentialcms/query';

declare const visitorText: string;
const safe = searchQuery({ text: visitorText }, 'name url');   // the text is $searchText
// never: searchQuery({ text: 'x' }, `name ${visitorText}`)    // the selection is pasted into the document
```

## What the package protects against

| Threat | Protection |
|---|---|
| GraphQL injection through values (an alias like `x") { id } } mutation {`) | every value is a typed variable; the document text never contains a value |
| a selection that closes its braces and adds an operation | `checkSelection`: balanced braces outside strings, no comments, no block strings, no unclosed strings, no operation keywords |
| a misspelled argument silently ignored | unknown `ListArgs`/`SearchArgs` keys throw `Not an argument` |
| a search that lists the whole site | `searchQuery` refuses an empty search |
| a loader deleting live content after a partial read | `walkChildren`/`collectChildren` throw unless the walk reached its end |
| a runaway walk | `maxPages` (10 000) and the `signal` |

## What it cannot protect against

- **Selections from untrusted input.** `checkSelection` stops breaking out of the braces; it does not stop a
  selection from asking for any readable field. Selections are code.
- **What a user may read.** The server's policies decide. A query with an administrator's key returns what the
  administrator can see, drafts and internal content included in some queries. Use credentials with the least rights
  (see [authentication.md](authentication.md)).
- **Expensive queries.** A large page size with a deep selection costs the server. The server's limits (depth 12,
  complexity 1000, 100 per page) apply; keep your own values in sensible bounds when they come from a URL.
- **HTML in answers.** Rich text `html` is the editors' markup; names and titles are plain text. Escape or sanitize
  before rendering (`@exponentialcms/richtext`).

## Rules for your code

1. Selections are constants of your source. Choose between them; never concatenate visitor input into one.
2. Validate values that come from a URL before passing them: numbers are positive integers, `sortField` is one of
   `SortField`, page sizes are capped.

```ts
import type { SortField } from '@exponentialcms/query';

const SORTS: readonly SortField[] = ['PUBLISHED', 'NAME', 'PRIORITY'];
function fromUrl(params: URLSearchParams): { limit: number; sortField: SortField } {
  const limit = Math.min(50, Math.max(1, Number.parseInt(params.get('limit') ?? '20', 10) || 20));
  const wanted = params.get('sort') as SortField | null;
  return { limit, sortField: wanted && SORTS.includes(wanted) ? wanted : 'PUBLISHED' };
}
```

3. Build static sites with a key whose owner has only the anonymous read policies.
4. Treat a thrown walk as "unknown", never as "empty".

## Reporting a vulnerability

Privately to the maintainers (the repository's security policy on GitHub, or info@se7enx.com), not in a public issue.
