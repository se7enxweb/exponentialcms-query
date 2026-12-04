// A node with a list below it: every list argument, totalCount on and off, and immutable builders.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { nodeQuery, type ListArgs } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const client = createClient({ url: 'https://demo.example.com', fetch: demoSite().fetch });
type Item = { name: string; classIdentifier: string };
type Data = { node: { name: string; children: { totalCount?: number; pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Item[] } } | null };

const home = nodeQuery({ urlAlias: '' }, 'name');

// the whole subtree to depth 2, articles only, by name
const args: ListArgs = { classes: ['ng_article'], depth: 2, sortField: 'NAME', sortOrder: 'ASC', limit: 3, offset: 1 };
const articles = home.children(args, 'name classIdentifier');
const a = await client.request<Data>(articles.document, articles.variables);
show(a.node?.children.nodes.map((n) => n.name));
assert.equal(a.node?.children.totalCount, 5);
assert.deepEqual(a.node?.children.nodes.map((n) => n.name), ['Mobility food', 'Running in the rain', 'Stretching after work']);
assert.equal(a.node?.children.pageInfo.hasNextPage, true);

// total = false leaves out totalCount (it costs one count query on the server)
const cheap = home.children({ first: 2 }, 'name', false);
assert.ok(!cheap.document.includes('totalCount'));
assert.ok(articles.document.includes('totalCount'));

// children() returns a new query: the one it came from does not change
assert.ok(!home.document.includes('children'));
assert.equal(Object.keys(home.variables).length, 1);

// the list arguments become variables with the prefix "list"
assert.deepEqual(Object.keys(articles.variables).sort(), ['listClasses', 'listDepth', 'listLimit', 'listOffset', 'listSortField', 'listSortOrder', 'nodeUrlAlias']);
// an argument the builder does not know is refused when the query is built (reading document or variables),
// not when children() is called
const odd = home.children({ colour: 'red' } as unknown as ListArgs, 'name');
assert.throws(() => odd.document, /Not an argument: colour/);
assert.throws(() => odd.variables, /Not an argument: colour/);
// undefined values are left out, so optional arguments can be passed through as they are
// (with exactOptionalPropertyTypes such values come from untyped input, e.g. a parsed URL)
const fromInput = JSON.parse('{"depth": 2}') as ListArgs;
(fromInput as Record<string, unknown>)['limit'] = undefined;
const passthrough = home.children(fromInput, 'name');
assert.deepEqual(Object.keys(passthrough.variables).sort(), ['listDepth', 'nodeUrlAlias']);
