# FAQ

**What this is.** Short answers to common questions about `@exponentialcms/query`. **When to use it.** Before opening
an issue.

Quick example: *Can I use it without `@exponentialcms/client`?* Yes, any client takes `document` and `variables`:

```ts
import { nodeQuery } from '@exponentialcms/query';

const q = nodeQuery({ id: 2 }, 'name');
await fetch('https://www.example.com/api/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: q.document, variables: q.variables }),
});
```

**Does it send requests?** Only `walkChildren`/`collectChildren`, through the client you pass. The builders only
build.

**Does it validate my selection against the schema?** No. It checks that the selection is safe to paste (braces,
strings, comments). The server validates the fields.

**Why can't I pass a value inside the selection?** Selections are code; values are variables. For an argument
inside a selection with a value from outside, write that query by hand with a variable.

**Can I query several nodes in one request?** Not with these builders (one root field each). Write the document by
hand with aliases, or send several built queries in parallel.

**Why does `children()` not change my query?** Builders are immutable; `children()` returns a new query. Use its
return value.

**Why did `Not an argument` appear only later?** List and search arguments are checked when the document is built,
which happens when `document` or `variables` is read.

**Can a walk resume after a failure?** No, on purpose: a resumed walk is not a complete walk if the tree changed in
between. Run it again.

**Why does a walk return the same object twice?** An object with several locations comes once per location
(`location.id` differs). Deduplicate by `id` if you want objects, not places.

**Is there a `content(id:)` builder?** No: `nodeQuery` finds nodes. Write `content(id:)` by hand when you have an
object id.

**Which Exponential versions?** 6.0 and later, with the GraphQL API switched on.

**License?** MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
