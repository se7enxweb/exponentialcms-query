/** The built documents against a real Exponential: EXPONENTIAL_CONTRACT_URL (a demo or test site, never production). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nodeQuery, searchQuery } from '../src/index.js';

const url = process.env['EXPONENTIAL_CONTRACT_URL'];
const skip = url ? false : 'EXPONENTIAL_CONTRACT_URL is not set';

async function run(q: { document: string; variables: Record<string, unknown> }): Promise<{ data?: unknown; errors?: unknown[] }> {
  const response = await fetch(`${(url ?? '').replace(/\/+$/, '')}/api/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: q.document, variables: q.variables }),
  });
  return (await response.json()) as { data?: unknown; errors?: unknown[] };
}

test('the documents are valid on the server', { skip }, async () => {
  const node = await run(nodeQuery({ urlAlias: '' }, 'id name').children({ sortField: 'PRIORITY', sortOrder: 'ASC', first: 3 }, 'id name'));
  assert.equal(node.errors, undefined, JSON.stringify(node.errors));
  const search = await run(searchQuery({ text: 'the', facets: ['class'], limit: 3 }, 'id name'));
  assert.equal(search.errors, undefined, JSON.stringify(search.errors));
});

test('walkChildren reads every page below the root', { skip }, async () => {
  const { collectChildren } = await import('../src/index.js');
  const client = {
    async request<T>(document: string, variables?: Record<string, unknown>): Promise<T> {
      const answer = await run({ document, variables: variables ?? {} });
      assert.equal(answer.errors, undefined, JSON.stringify(answer.errors));
      return answer.data as T;
    },
  };
  const nodes = await collectChildren(client, { parentId: 2, depth: 2, pageSize: 2, selection: 'name', maxPages: 500 });
  assert.ok(nodes.length > 0);
  assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length);
});
