// walkDocument and a RequestClient of your own: the package needs no particular GraphQL client.
import assert from 'node:assert/strict';
import { collectChildren, walkDocument, type RequestClient } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const site = demoSite();

// any object with request(document, variables) fits: here plain fetch
const plain: RequestClient = {
  async request<T>(document: string, variables?: Record<string, unknown>): Promise<T> {
    const response = await site.fetch('https://demo.example.com/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: document, variables }),
    });
    const answer = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (answer.errors?.length) throw new Error(answer.errors.map((e) => e.message).join('; '));
    return answer.data as T;
  },
};

const nodes = await collectChildren(plain, { parentId: 556, selection: 'name' });
assert.equal(nodes.length, 3);

// the document of the walk, e.g. to store it as a persisted query
const document = walkDocument('name url');
show(document);
assert.match(document, /^query ExponentialWalkChildren\(\$parentId: Int!/);
assert.ok(document.includes('nodes { id remoteId modified location { id } name url }'));
assert.throws(() => walkDocument('name }'), /unbalanced/);
// $& in a selection stays as it is (no replacement pattern)
assert.ok(walkDocument('a: name').includes('a: name'));
