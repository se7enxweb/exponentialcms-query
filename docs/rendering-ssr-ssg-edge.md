# SSR, SSG and the edge

**What this is.** Using the builders in server-rendered pages, static builds (with complete walks of the content
tree), edge functions and browsers. **When to use it.** Deciding where queries run and how to read all content for a
build.

Quick example, a static build that reads every page:

```ts
import { collectChildren } from '@exponentialcms/query';

const pages = await collectChildren<{ name: string; urlAlias: string }>(client, { parentId: 2, depth: 20, selection: 'name urlAlias' });
for (const page of pages) {
  // write `/${page.urlAlias}/index.html`
}
```

## Server-side rendering

Build the query per request from the URL; values become variables, so the path is safe to pass:

```ts
import { nodeQuery } from '@exponentialcms/query';

export async function render(incoming: Request): Promise<Response> {
  const alias = decodeURIComponent(new URL(incoming.url).pathname).replace(/^\/+|\/+$/g, '');
  const q = nodeQuery({ urlAlias: alias }, 'name ... on ng_article { title intro { html } }');
  const result = await client.execute<{ node: { name: string } | null }>(q.document, q.variables, { signal: incoming.signal });
  if (!result.data.node) return new Response('Not found', { status: 404 });
  return new Response(result.data.node.name, { headers: { 'Cache-Control': 'public, s-maxage=300', 'Cache-Tag': result.cacheTags.join(',') } });
}
```

- One request per page: put the node and its list in one `nodeQuery(...).children(...)`.
- Build documents per request freely: builders are cheap pure functions.
- Escape every string before writing HTML; rich text needs a sanitizer (`@exponentialcms/richtext`).

## Static site generation

1. **List the pages** with `collectChildren` (or `walkChildren` to stream), with a key whose owner reads exactly what
   should be published.
2. **Render each page**, with a `nodeQuery` per page, or select everything the page needs in the walk's selection
   (fewer requests, larger answers).
3. **Rebuild on change**: a webhook to a small route that verifies the signature, then calls your build hook.

The walk throws when it cannot read to the end, so a build never publishes half a site and never deletes pages it
merely failed to read. Let the build fail; the previous deployment stays online.

Generator notes:

| Generator | Where the walk goes |
|---|---|
| Astro | a content loader, or `getStaticPaths()` |
| Eleventy | a global data file (`_data/pages.js`) returning `collectChildren(...)` |
| Gatsby | `sourceNodes`, creating a node per walked item (`id` + `location.id` is unique) |
| VitePress, Docusaurus | a build-time data loader |
| Next.js | `generateStaticParams()` |

Framework packages (`@exponentialcms/astro`, `@exponentialcms/eleventy` and others) wire this up for you.

## The edge

The builders use no runtime API; `walkChildren` uses `AbortSignal.throwIfAborted`. Both run on Workers, Vercel and
Netlify edge functions and Deno Deploy. Walks are for build steps, not for edge requests: an edge request should run
one or two queries.

## The browser

The builders are fine in a browser bundle (small, no dependencies). The site must allow your origin (CORS), and the
browser reads anonymously or with a visitor's token. Never build a selection from user input in a browser either: the
selection is code.
