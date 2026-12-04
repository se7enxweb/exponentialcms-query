// walkChildren: every content below a node, page by page, with the four fields a loader needs.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { walkChildren, type WalkedNode, type WalkOptions } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const site = demoSite();
const client = createClient({ url: 'https://demo.example.com', fetch: site.fetch });

const options: WalkOptions = {
  parentId: 2,
  depth: 3,
  classes: ['ng_article', 'ng_recipe'],
  selection: 'name urlAlias classIdentifier',
  pageSize: 2,
  sortField: 'PUBLISHED',
  sortOrder: 'ASC',
  language: 'eng-US',
  maxPages: 100,
};

type Fields = { name: string; urlAlias: string; classIdentifier: string };
const seen: WalkedNode<Fields>[] = [];
for await (const node of walkChildren<Fields>(client, options)) {
  // id, remoteId, modified and location { id } are always there
  seen.push(node);
}
show(seen.map((n) => `${n.location?.id} ${n.name}`));
assert.equal(seen.length, 6);
assert.equal(site.requests.length, 3);
assert.equal(seen[0]?.name, 'Mobility food');
assert.equal(typeof seen[0]?.remoteId, 'string');

// stopping: an AbortSignal is checked before each page
const controller = new AbortController();
let count = 0;
await assert.rejects(
  (async () => {
    for await (const node of walkChildren(client, { parentId: 2, depth: 3, selection: 'name', pageSize: 2, signal: controller.signal })) {
      count++;
      if (node.id) controller.abort();
    }
  })(),
  { name: 'AbortError' },
);
assert.equal(count, 2); // the rest of the first page, then the walk stops before the next request

// options are checked before any request
await assert.rejects(walkChildren(client, { parentId: 0, selection: 'name' }).next(), /parentId/);
await assert.rejects(walkChildren(client, { parentId: 2, selection: 'name', pageSize: 2.5 }).next(), /pageSize/);
// a node that cannot be read
await assert.rejects(walkChildren(client, { parentId: 99999, selection: 'name' }).next(), /cannot be read/);
