// collectChildren in a content loader, and why an incomplete walk throws instead of returning a part.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { collectChildren, type RequestClient } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const client = createClient({ url: 'https://demo.example.com', fetch: demoSite().fetch });

// a static site generator's loader: every article, then sync the local store
const store = new Map<number, { name: string; modified: string | null }>([[999, { name: 'deleted on the CMS', modified: null }]]);
const articles = await collectChildren<{ name: string }>(client, { parentId: 2, depth: 3, classes: ['ng_article'], selection: 'name' });
const ids = new Set(articles.map((a) => a.id));
for (const a of articles) store.set(a.id, { name: a.name, modified: a.modified });
for (const id of store.keys()) if (!ids.has(id)) store.delete(id); // safe: the walk reached the end
show([...store.values()].map((v) => v.name));
assert.equal(store.size, 5);
assert.ok(!store.has(999));

// A server that breaks off: hasNextPage true, but no cursor. collectChildren throws and returns nothing,
// so the loader never deletes what it did not see.
const broken: RequestClient = {
  async request<T>(): Promise<T> {
    return { children: { pageInfo: { hasNextPage: true, endCursor: null }, nodes: [{ id: 1, remoteId: null, modified: null, location: { id: 1 } }] } } as T;
  },
};
await assert.rejects(collectChildren(broken, { parentId: 2, selection: 'name' }), /gave no cursor/);

const looping: RequestClient = {
  async request<T>(_doc: string, variables?: Record<string, unknown>): Promise<T> {
    const n = variables?.['after'] ? 2 : 1;
    return { children: { pageInfo: { hasNextPage: true, endCursor: 'same' }, nodes: [{ id: n, remoteId: null, modified: null, location: { id: n } }] } } as T;
  },
};
await assert.rejects(collectChildren(looping, { parentId: 2, selection: 'name' }), /repeated the cursor/);

const endless: RequestClient = {
  async request<T>(_doc: string, variables?: Record<string, unknown>): Promise<T> {
    const n = Number(variables?.['after'] ?? 0) + 1;
    return { children: { pageInfo: { hasNextPage: true, endCursor: String(n) }, nodes: [{ id: n, remoteId: null, modified: null, location: { id: n } }] } } as T;
  },
};
await assert.rejects(collectChildren(endless, { parentId: 2, selection: 'name', maxPages: 5 }), /more than 5 pages/);
