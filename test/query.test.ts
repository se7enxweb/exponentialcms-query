import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSelection, childrenQuery, nodeQuery, searchQuery } from '../src/index.js';

test('a node with its children, values as variables', () => {
  const q = nodeQuery({ urlAlias: 'news" } evil' }, 'name url').children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name ... on ng_article { title }');
  assert.equal(
    q.document,
    'query ExponentialNode($nodeUrlAlias: String, $listClasses: [String!], $listSortField: ContentSortField, $listSortOrder: SortOrder, $listFirst: Int) ' +
      '{ node(urlAlias: $nodeUrlAlias) { name url children(classes: $listClasses, sortField: $listSortField, sortOrder: $listSortOrder, first: $listFirst) ' +
      '{ totalCount pageInfo { hasNextPage endCursor } nodes { name ... on ng_article { title } } } } }',
  );
  assert.deepEqual(q.variables, { nodeUrlAlias: 'news" } evil', listClasses: ['ng_article'], listSortField: 'PUBLISHED', listSortOrder: 'DESC', listFirst: 10 });
  assert.equal(nodeQuery({ id: 2 }, 'name', 'ger-DE').document, 'query ExponentialNode($nodeId: Int, $nodeLanguage: String) { node(id: $nodeId, language: $nodeLanguage) { name } }');
  assert.throws(() => nodeQuery({ id: 2, urlAlias: 'x' } as never, 'name'), TypeError);
});

test('children by parent id and a search with facets', () => {
  const c = childrenQuery(2, { depth: 2, limit: 5 }, 'id', false);
  assert.equal(c.document, 'query ExponentialChildren($listParentId: Int!, $listDepth: Int, $listLimit: Int) { children(parentId: $listParentId, depth: $listDepth, limit: $listLimit) { pageInfo { hasNextPage endCursor } nodes { id } } }');
  assert.deepEqual(c.variables, { listParentId: 2, listDepth: 2, listLimit: 5 });
  const s = searchQuery({ text: 'mobility', facets: ['class'], limit: 10 }, 'name url');
  assert.match(s.document, /^query ExponentialSearch\(\$searchText: String, \$searchFacets: \[String!\], \$searchLimit: Int\) \{ search\(text: \$searchText, facets: \$searchFacets, limit: \$searchLimit\) \{ totalCount engine facets \{ field values \{ value name count \} \}/);
  assert.throws(() => searchQuery({ limit: 5 }, 'name'), /text or a filter/);
});

test('selections are checked', () => {
  assert.equal(checkSelection(' name url '), 'name url');
  assert.throws(() => checkSelection(''), TypeError);
  assert.throws(() => checkSelection('name } mutation { x'), TypeError);
  assert.throws(() => checkSelection('query { a }'), TypeError);
  assert.equal(checkSelection('name(x: "}") { a }'), 'name(x: "}") { a }', 'a brace in a string is not a brace');
  assert.throws(() => nodeQuery({ id: 1 }, 'name').children({ limit: 1 }, 'x {'), TypeError);
  assert.throws(() => childrenQuery(1, { bogus: 1 } as never, 'id'), /Not an argument/);
});
