// Types: BuiltQuery<TData> carries the answer type; SortField and SortOrder; cache tags with execute().
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { childrenQuery, NodeQuery, nodeQuery, type BuiltQuery, type SortField, type SortOrder } from '@exponentialcms/query';
import { demoSite } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const client = createClient({ url: 'https://demo.example.com', fetch: demoSite().fetch });

interface Teaser { name: string; url: string }
// the answer type travels with the query
const latest: BuiltQuery<{ children: { nodes: Teaser[] } }> = childrenQuery<{ children: { nodes: Teaser[] } }>(556, { first: 2 }, 'name url', false);
// read it back with typeof q.__data
const data = await client.request<NonNullable<typeof latest.__data>>(latest.document, latest.variables);
const first: Teaser | undefined = data.children.nodes[0];
assert.equal(first?.name, 'Ten minutes of mobility');

// NodeQuery and nodeQuery are the same thing; children<T>() adds to the type
const page = new NodeQuery<{ node: { name: string } }>({ id: 556 }, 'name').children<{ nodes: Teaser[] }>({ first: 1 }, 'name url');
assert.ok(page instanceof NodeQuery);
assert.equal(nodeQuery({ id: 556 }, 'name').document, new NodeQuery({ id: 556 }, 'name').document);

// sorting from a URL parameter, checked against the union types
const sortFields: readonly SortField[] = ['PATH', 'PUBLISHED', 'MODIFIED', 'SECTION', 'DEPTH', 'CLASS_IDENTIFIER', 'CLASS_NAME', 'PRIORITY', 'NAME', 'NODE_ID'];
function sortFrom(param: string | null): { sortField: SortField; sortOrder: SortOrder } {
  const [field, order] = (param ?? '').split(':');
  return {
    sortField: sortFields.includes(field as SortField) ? (field as SortField) : 'PUBLISHED',
    sortOrder: order === 'asc' ? 'ASC' : 'DESC',
  };
}
assert.deepEqual(sortFrom('NAME:asc'), { sortField: 'NAME', sortOrder: 'ASC' });
assert.deepEqual(sortFrom('DROP TABLE'), { sortField: 'PUBLISHED', sortOrder: 'DESC' });

// execute() gives the cache tags of the list (pl<parent> for lists below a node)
const result = await client.execute(childrenQuery(556, sortFrom('NAME:asc'), 'name').document, childrenQuery(556, sortFrom('NAME:asc'), 'name').variables);
show(result.cacheTags);
assert.ok(result.cacheTags.includes('pl556'));
assert.equal(page.variables['listFirst'], 1);
