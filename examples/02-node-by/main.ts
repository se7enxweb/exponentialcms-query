// A node by each of the four keys, in a language, and the refusals of a wrong key.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { nodeQuery, type NodeBy } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const client = createClient({ url: 'https://demo.example.com', fetch: demoSite().fetch });
type Data = { node: { name: string; language: string } | null };

const ways: NodeBy[] = [
  { id: 868 },                                      // the node (location) id
  { remoteId: 'remote-401' },                       // the remote id
  { path: '/1/2/556/868/' },                        // the path string
  { urlAlias: 'fitness/ten-minutes-of-mobility' },  // the URL alias ('' is the root of the siteaccess)
];
for (const by of ways) {
  const q = nodeQuery(by, 'name language');
  const { node } = await client.request<Data>(q.document, q.variables);
  show(Object.keys(by)[0], '->', node?.name);
  assert.equal(node?.name, 'Ten minutes of mobility');
}

// the root of the siteaccess
const root = nodeQuery({ urlAlias: '' }, 'name');
assert.equal((await client.request<Data>(root.document, root.variables)).node?.name, 'Fit & Healthy');

// a translation: the third argument
const german = nodeQuery({ id: 868 }, 'name language', 'ger-DE');
const de = await client.request<Data>(german.document, german.variables);
assert.deepEqual(de.node, { ...de.node, name: 'Zehn Minuten Mobilität', language: 'ger-DE' });

// not there, or not readable for this user: null, not an error
const missing = nodeQuery({ urlAlias: 'no/such/page' }, 'name');
assert.equal((await client.request<Data>(missing.document, missing.variables)).node, null);

// exactly one key
assert.throws(() => nodeQuery({ id: 1, urlAlias: 'x' } as unknown as NodeBy, 'name'), /exactly one/);
assert.throws(() => nodeQuery({ slug: 'x' } as unknown as NodeBy, 'name'), /exactly one/);
