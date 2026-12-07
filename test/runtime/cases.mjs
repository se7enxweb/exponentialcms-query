// Runtime cases of @exponentialcms/query: run by exponentialcms-ci's runtime matrix in Node.js, Bun, Deno and workerd
// against its echo server. The built package writes the documents; a minimal RequestClient over each runtime's own
// fetch sends them over real HTTP, so the builders, the walk (async generators, AbortSignal) and the JSON round trip
// are what is tested in each runtime.
/* global fetch, AbortController, AbortSignal */
import { checkSelection, childrenQuery, collectChildren, nodeQuery, searchQuery, walkChildren, walkDocument } from '../../dist/esm/index.js';

/** A RequestClient over fetch (called as a plain function, as workerd requires), against the echo server. */
function echoClient(base, headers = {}) {
  return {
    async request(document, variables) {
      const response = await fetch(`${base}/api/graphql`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-siteaccess': 'site', ...headers },
        body: JSON.stringify({ query: document, variables }),
      });
      const body = await response.json();
      if (!response.ok || body.errors) throw new Error(`HTTP ${response.status}: ${JSON.stringify(body.errors ?? body)}`);
      return body.data;
    },
  };
}

/**
 * A client that sends every page of a walk to the echo server, checks that the document and variables arrived
 * unchanged, and answers a page of `perPage` nodes out of `total` from the cursor it was sent.
 */
function pagingClient(base, { total, perPage, repeatCursor = false, headers = {} }) {
  const echo = echoClient(base, headers);
  return {
    async request(document, variables) {
      const { echo: seen } = await echo.request(document, variables);
      if (seen.query !== document) throw new Error('the document did not arrive unchanged');
      if (JSON.stringify(seen.variables) !== JSON.stringify(variables)) throw new Error('the variables did not arrive unchanged');
      const from = variables.after ? Number(variables.after.slice(1)) : 0;
      const to = Math.min(from + perPage, total);
      const nodes = [];
      for (let i = from + 1; i <= to; i++) nodes.push({ id: 100 + i, remoteId: `r${i}`, modified: '2026-12-01T00:00:00Z', location: { id: 500 + i }, name: `Node ${i}` });
      return { children: { pageInfo: { hasNextPage: to < total, endCursor: repeatCursor ? `c${perPage}` : `c${to}` }, nodes } };
    },
  };
}

const graphqlRequests = async (base) => (await (await fetch(`${base}/log`)).json()).filter((r) => r.path === '/api/graphql').length;

export default [
  {
    name: 'nodeQuery().children(): the document and its variables reach the server unchanged as JSON',
    async run({ base, assert }) {
      const q = nodeQuery({ urlAlias: 'news' }, 'name url', 'eng-US')
        .children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url ... on ng_article { title }');
      const { echo } = await echoClient(base).request(q.document, q.variables);
      assert.equal(echo.query, q.document);
      assert.deepEqual(echo.variables, q.variables);
      assert.equal(echo.siteaccess, 'site');
      assert.equal(echo.variables.nodeUrlAlias, 'news');
      assert.deepEqual(echo.variables.listClasses, ['ng_article']);
    },
  },
  {
    name: 'searchQuery(): a hostile text stays a variable, never part of the document',
    async run({ base, assert }) {
      const text = 'x") { id } } mutation { deleteContent(id: 1) { status } } #';
      const q = searchQuery({ text, classes: ['ng_article'], facets: ['class'], limit: 5 }, 'name url');
      assert.ok(!q.document.includes('deleteContent'), 'the text leaked into the document');
      const { echo } = await echoClient(base).request(q.document, q.variables);
      assert.equal(echo.variables.searchText, text);
      assert.equal(echo.query, q.document);
    },
  },
  {
    name: 'childrenQuery() with offset paging and checkSelection() refusing a break-out',
    async run({ base, assert }) {
      const q = childrenQuery(2, { depth: 2, limit: 3, offset: 6 }, 'name');
      const { echo } = await echoClient(base).request(q.document, q.variables);
      assert.deepEqual(echo.variables, q.variables);
      let refused = false;
      try { checkSelection('name } } mutation { x'); } catch (error) { refused = error instanceof TypeError; }
      assert.ok(refused, 'checkSelection accepted a selection that leaves its braces');
    },
  },
  {
    name: 'collectChildren(): a walk of three pages over HTTP, every node once, in order',
    async run({ base, assert }) {
      await fetch(`${base}/log/reset`, { method: 'POST' });
      const nodes = await collectChildren(pagingClient(base, { total: 7, perPage: 3 }), { parentId: 2, pageSize: 3, selection: 'name' });
      assert.deepEqual(nodes.map((n) => n.id), [101, 102, 103, 104, 105, 106, 107]);
      assert.equal(nodes[6].name, 'Node 7');
      assert.equal(await graphqlRequests(base), 3);
    },
  },
  {
    name: 'walkChildren(): the document is walkDocument(selection), the cursor goes out as $after',
    async run({ base, assert }) {
      const sent = [];
      const inner = pagingClient(base, { total: 4, perPage: 2 });
      const client = { request: (document, variables) => { sent.push({ document, variables }); return inner.request(document, variables); } };
      const ids = [];
      for await (const node of walkChildren(client, { parentId: 2, pageSize: 2, depth: 3, classes: ['ng_article'], selection: 'name' })) ids.push(node.id);
      assert.deepEqual(ids, [101, 102, 103, 104]);
      assert.equal(sent[0].document, walkDocument('name'));
      assert.equal(sent[0].variables.after, undefined);
      assert.equal(sent[1].variables.after, 'c2');
      assert.deepEqual(sent[1].variables.classes, ['ng_article']);
    },
  },
  {
    name: 'walkChildren(): an AbortController stops the walk before its next request, with the signal\'s reason',
    async run({ base, assert }) {
      await fetch(`${base}/log/reset`, { method: 'POST' });
      const controller = new AbortController();
      const seen = [];
      const error = await assert.rejects(async () => {
        for await (const node of walkChildren(pagingClient(base, { total: 9, perPage: 3 }), { parentId: 2, pageSize: 3, selection: 'name', signal: controller.signal })) {
          seen.push(node.id);
          if (seen.length === 2) controller.abort();
        }
      });
      assert.equal(error.name, 'AbortError');
      assert.deepEqual(seen, [101, 102, 103]);
      assert.equal(await graphqlRequests(base), 1);
    },
  },
  {
    name: 'walkChildren(): AbortSignal.timeout() fired during a slow page ends the walk before the next one',
    async run({ base, assert }) {
      await fetch(`${base}/log/reset`, { method: 'POST' });
      const client = pagingClient(base, { total: 6, perPage: 3, headers: { 'X-Echo-Delay': '400' } });
      const error = await assert.rejects(() => collectChildren(client, { parentId: 2, pageSize: 3, selection: 'name', signal: AbortSignal.timeout(150) }));
      assert.equal(error.name, 'TimeoutError');
      assert.equal(await graphqlRequests(base), 1);
    },
  },
  {
    name: 'a walk refuses to end quietly: a repeated cursor throws, a server error passes through',
    async run({ base, assert }) {
      const repeated = await assert.rejects(() => collectChildren(pagingClient(base, { total: 9, perPage: 3, repeatCursor: true }), { parentId: 2, pageSize: 3, selection: 'name' }));
      assert.match(repeated.message, /^exponential: the server repeated the cursor/);
      const failed = await assert.rejects(() => collectChildren(echoClient(base, { 'X-Echo-Status': '503' }), { parentId: 2, selection: 'name' }));
      assert.match(failed.message, /HTTP 503/);
    },
  },
];
