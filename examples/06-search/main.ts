// searchQuery: text, filters, dates, facets, the engine, and the rule that a search needs a text or a filter.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { searchQuery, type SearchArgs } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const client = createClient({ url: 'https://demo.example.com', fetch: demoSite().fetch });
interface Data {
  search: {
    totalCount: number;
    engine: string;
    facets?: { field: string; values: { value: string; name: string; count: number }[] }[];
    nodes: { name: string }[];
  };
}

// a text, limited to articles below Fitness and Healthy eating, with facets
const args: SearchArgs = { text: 'mobility', classes: ['ng_article'], subtree: [556, 557], facets: ['class', 'year'], limit: 10 };
const q = searchQuery(args, 'name url');
const data = await client.request<Data>(q.document, q.variables);
show(data.search.engine, data.search.totalCount, data.search.nodes.map((n) => n.name), JSON.stringify(data.search.facets));
assert.equal(data.search.totalCount, 2);
assert.equal(data.search.engine, 'ezsearch');
assert.deepEqual(data.search.facets?.find((f) => f.field === 'year')?.values.map((v) => v.value).sort(), ['2025', '2026']);

// a filter alone is a search too: everything published in 2026 before March
const dated = searchQuery({ publishedAfter: '2026-01-01T00:00:00Z', publishedBefore: '2026-03-01T00:00:00Z', sections: [1] }, 'name');
assert.ok(dated.document.includes('$searchPublishedAfter: String'));
const inWinter = await client.request<Data>(dated.document, dated.variables);
assert.ok(inWinter.search.nodes.some((n) => n.name === 'Breakfast that lasts'));

// facets are asked for only when you name some
assert.ok(!searchQuery({ text: 'soup' }, 'name').document.includes('facets {'));

// no text and no filter: refused before anything is sent (it would list the whole site)
assert.throws(() => searchQuery({ limit: 5 }, 'name'), /text or a filter/);
assert.throws(() => searchQuery({ text: '   ' }, 'name'), /text or a filter/);
