// The 30-second start: build a query for a node and its newest articles, run it with @exponentialcms/client.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const site = demoSite(); // remove `fetch: site.fetch` below to ask a real site
const client = createClient({ url: 'https://demo.example.com', siteaccess: 'site', fetch: site.fetch });

const fitness = nodeQuery({ urlAlias: 'fitness' }, 'name url').children(
  { classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 2 },
  'name url',
);

interface Data {
  node: { name: string; url: string; children: { totalCount: number; nodes: { name: string; url: string }[] } } | null;
}
const data = await client.request<Data>(fitness.document, fitness.variables);
show(data.node?.name, data.node?.children.nodes.map((n) => n.name));

assert.equal(data.node?.name, 'Fitness');
assert.equal(data.node?.children.totalCount, 3);
assert.deepEqual(data.node?.children.nodes.map((n) => n.name), ['Stretching after work', 'Running in the rain']);
// the values travel as variables, never inside the text
assert.equal(fitness.variables['nodeUrlAlias'], 'fitness');
assert.ok(!fitness.document.includes('"fitness"'));
