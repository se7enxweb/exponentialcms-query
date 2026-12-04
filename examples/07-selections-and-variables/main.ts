// What a selection may hold, what checkSelection refuses, and why visitor input cannot change a query.
import assert from 'node:assert/strict';
import { checkSelection, nodeQuery } from '@exponentialcms/query';
import { show } from '../_mock/site.js';

// fields, nested fields, inline fragments, arguments with string literals, aliases: all fine
assert.equal(checkSelection('  name url  '), 'name url');
checkSelection('name ... on ng_article { title intro { html } image { variations(aliases: ["medium"]) { url } } }');
checkSelection('heading: name');

// refused
const refused: [string, RegExp][] = [
  ['', /at least one field/],
  ['name } } mutation { deleteContent(id: 2) { status', /unbalanced|operation|comment/],
  ['name }', /unbalanced/],
  ['name # } a comment could hide a brace', /comment/],
  ['name """ block """', /block string/],
  ['name(text: "unclosed)', /unclosed string/],
  ['query Q { name }', /not an operation/],
  ['fragment F on Content { name }', /not an operation/],
];
for (const [selection, reason] of refused) {
  assert.throws(() => checkSelection(selection), reason, selection);
}

// a visitor's input goes into a variable, so it can contain anything
const evil = 'about") { id } } mutation { deleteContent(id: 2) { status } } #';
const q = nodeQuery({ urlAlias: evil }, 'name');
show(q.document);
assert.equal(q.variables['nodeUrlAlias'], evil);
assert.equal(q.document, 'query ExponentialNode($nodeUrlAlias: String) { node(urlAlias: $nodeUrlAlias) { name } }');
