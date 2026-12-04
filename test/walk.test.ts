import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectChildren, walkChildren, walkDocument, type RequestClient } from '../src/index.js';

function pages(answers: unknown[]): RequestClient & { calls: Record<string, unknown>[] } {
  const calls: Record<string, unknown>[] = [];
  return {
    calls,
    async request<T>(_doc: string, variables?: Record<string, unknown>): Promise<T> {
      calls.push(variables ?? {});
      const next = answers.shift();
      if (next === undefined) throw new Error('no more pages');
      return next as T;
    },
  };
}

const node = (id: number) => ({ id, remoteId: `r${id}`, modified: null, location: { id: id + 100 }, name: `n${id}` });

test('walkChildren follows the cursors to the end', async () => {
  const client = pages([
    { children: { pageInfo: { hasNextPage: true, endCursor: 'a' }, nodes: [node(1), node(2)] } },
    { children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [node(3)] } },
  ]);
  const all = await collectChildren(client, { parentId: 2, selection: 'name', pageSize: 2, classes: ['article'] });
  assert.deepEqual(all.map((n) => n.id), [1, 2, 3]);
  assert.equal(client.calls[0]?.['after'], undefined);
  assert.equal(client.calls[1]?.['after'], 'a');
  assert.deepEqual(client.calls[0]?.['classes'], ['article']);
  assert.equal(client.calls[0]?.['first'], 2);
});

test('a walk that cannot reach the end throws', async () => {
  const repeated = pages([
    { children: { pageInfo: { hasNextPage: true, endCursor: 'a' }, nodes: [node(1)] } },
    { children: { pageInfo: { hasNextPage: true, endCursor: 'a' }, nodes: [node(2)] } },
  ]);
  await assert.rejects(collectChildren(repeated, { parentId: 2, selection: 'name' }), /repeated the cursor/);
  const noCursor = pages([{ children: { pageInfo: { hasNextPage: true, endCursor: null }, nodes: [] } }]);
  await assert.rejects(collectChildren(noCursor, { parentId: 2, selection: 'name' }), /gave no cursor/);
  const many = pages([{ children: { pageInfo: { hasNextPage: true, endCursor: 'x' }, nodes: [] } }]);
  await assert.rejects(collectChildren(many, { parentId: 2, selection: 'name', maxPages: 1 }), /more than 1 pages/);
  const unreadable = pages([{ children: null }]);
  await assert.rejects(collectChildren(unreadable, { parentId: 2, selection: 'name' }), /cannot be read/);
});

test('the walk checks its input', async () => {
  assert.throws(() => walkDocument('name } evil { x'), /unbalanced|selection/);
  assert.throws(() => walkDocument('name # comment'), /comment/);
  await assert.rejects(walkChildren(pages([]), { parentId: 0, selection: 'name' }).next(), /positive integer/);
  await assert.rejects(walkChildren(pages([]), { parentId: 2, selection: 'name', pageSize: 0 }).next(), /positive integer/);
  assert.ok(walkDocument('name $&').includes('name $&'));
});

test('an aborted walk stops before the next request', async () => {
  const controller = new AbortController();
  const client = pages([{ children: { pageInfo: { hasNextPage: true, endCursor: 'a' }, nodes: [node(1)] } }]);
  const seen: number[] = [];
  await assert.rejects(
    (async () => {
      for await (const n of walkChildren(client, { parentId: 2, selection: 'name', signal: controller.signal })) {
        seen.push(n.id);
        controller.abort();
      }
    })(),
    /abort/i,
  );
  assert.deepEqual(seen, [1]);
  assert.equal(client.calls.length, 1);
});
