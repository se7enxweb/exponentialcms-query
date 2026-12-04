# Testing with the mock

**What this is.** How to test code that uses the builders and the walk without a site: snapshot the documents,
answer them from a mock, and make walks fail on purpose. **When to use it.** Unit tests and CI.

Quick example, a builder is a pure function, so test its output directly:

```ts
import assert from 'node:assert/strict';
import { nodeQuery } from '@exponentialcms/query';

const q = nodeQuery({ id: 2 }, 'name');
assert.equal(q.document, 'query ExponentialNode($nodeId: Int) { node(id: $nodeId) { name } }');
assert.deepEqual(q.variables, { nodeId: 2 });
```

## Three levels

| Level | Test | Tool |
|---|---|---|
| the documents your code builds | exact text and variables | plain asserts, snapshots |
| your code with answers | the data path, empty lists, `null` nodes | a mock site (fetch) or a fake `RequestClient` |
| the documents against the real schema | that the selections validate | a contract test against a test site |

## The mock site

[`examples/_mock/tree.ts`](../examples/_mock/tree.ts) answers every document of this package from a small content
tree, the way the server does: by the variables, with depth, classes, sorting, `limit`/`offset`, cursors, languages,
`totalCount`, `pageInfo`, facets and cache tags. It plugs into `@exponentialcms/client` as its `fetch`:

```ts
import { createClient } from '@exponentialcms/client';
import { childrenQuery } from '@exponentialcms/query';
import { demoSite } from '../examples/_mock/tree.js';

const site = demoSite();
const mockClient = createClient({ url: 'https://test.invalid', fetch: site.fetch });
const q = childrenQuery(556, { first: 2 }, 'name');
const { children } = await mockClient.request<{ children: { nodes: { name: string }[] } }>(q.document, q.variables);
// site.requests[0].variables holds what was sent
```

It does not read the selection (every field comes back) and does not enforce policies or limits. Copy it into your
tests and change the tree.

## A fake RequestClient

For walks, a `RequestClient` that answers from a list of pages is the most direct test:

```ts
import { collectChildren, type RequestClient } from '@exponentialcms/query';

function pages(answers: unknown[]): RequestClient {
  return {
    async request<T>(): Promise<T> {
      const next = answers.shift();
      if (next === undefined) throw new Error('no more pages');
      return next as T;
    },
  };
}
const n = (id: number) => ({ id, remoteId: `r${id}`, modified: null, location: { id: id + 100 } });

const nodes = await collectChildren(pages([
  { children: { pageInfo: { hasNextPage: true, endCursor: 'a' }, nodes: [n(1)] } },
  { children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [n(2)] } },
]), { parentId: 2, selection: 'name' });
```

Test the failures your loader must survive: a page without a cursor, a repeated cursor, a `null` parent, an aborted
signal, a client that throws. Example 09 shows each.

## Contract tests

The package's own contract tests (`contract/query.contract.test.ts`) send the built documents to a real demo site and
assert there are no errors; CI runs them against a demo site in a container on every push:

```bash
EXPONENTIAL_CONTRACT_URL=https://demo.example.com npm run test:contract   # never a production site
```

Do the same for the selections of your application: one test per page type that sends its query to a test site.
