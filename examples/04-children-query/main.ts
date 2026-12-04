// childrenQuery: a list by parent node id, without the node itself.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { childrenQuery } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const client = createClient({ url: 'https://demo.example.com', fetch: demoSite().fetch });
type Data = { children: { totalCount: number; nodes: { name: string; url: string }[] } };

const q = childrenQuery(2, { depth: 1, sortField: 'PRIORITY' }, 'name url');
show(q.document);
const data = await client.request<Data>(q.document, q.variables);
assert.deepEqual(data.children.nodes.map((n) => n.name), ['Fitness', 'Healthy eating', 'Recipes']);
assert.equal(q.variables['listParentId'], 2);
assert.match(q.document, /^query ExponentialChildren\(\$listParentId: Int!, \$listDepth: Int, \$listSortField: ContentSortField\)/);

// no list arguments at all: only the parent
const plain = childrenQuery(556, {}, 'name');
assert.match(plain.document, /children\(parentId: \$listParentId\)/);
assert.equal((await client.request<Data>(plain.document, plain.variables)).children.totalCount, 3);

// a page by position
const second = childrenQuery(2, { depth: 2, classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', limit: 2, offset: 2 }, 'name', false);
const page = await client.request<{ children: { nodes: { name: string }[] } }>(second.document, second.variables);
assert.deepEqual(page.children.nodes.map((n) => n.name), ['Ten minutes of mobility', 'Breakfast that lasts']);
