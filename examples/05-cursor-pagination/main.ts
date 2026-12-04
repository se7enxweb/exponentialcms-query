// Cursor pagination: first/after, pageInfo, and a loop to the end.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { childrenQuery } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const site = demoSite();
const client = createClient({ url: 'https://demo.example.com', fetch: site.fetch });
interface Page {
  children: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { name: string }[] };
}

const names: string[] = [];
let after: string | undefined;
for (;;) {
  const q = childrenQuery(2, { depth: 3, sortField: 'NODE_ID', first: 4, ...(after ? { after } : {}) }, 'name', false);
  const page: Page = await client.request<Page>(q.document, q.variables);
  names.push(...page.children.nodes.map((n) => n.name));
  if (!page.children.pageInfo.hasNextPage || !page.children.pageInfo.endCursor) break;
  after = page.children.pageInfo.endCursor;
}
show(names.length, 'items in', site.requests.length, 'pages');
assert.equal(names.length, 9);
assert.equal(site.requests.length, 3);
// for walks of whole subtrees, walkChildren() does this loop with every safety check (example 08)
