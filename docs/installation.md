# Installation

**What this is.** How to add `@exponentialcms/query` to a project with each package manager and runtime. **When to
use it.** Setting up a project.

Quick example:

```bash
npm install @exponentialcms/query @exponentialcms/client
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/query` |
| pnpm | `pnpm add @exponentialcms/query` |
| Yarn | `yarn add @exponentialcms/query` |
| Bun | `bun add @exponentialcms/query` |
| Deno | `deno add npm:@exponentialcms/query`, or import `npm:@exponentialcms/query` directly |

The package has **no runtime dependencies** and no peer dependencies: it only writes documents. Add a GraphQL client
to send them; `@exponentialcms/client` is the one these documents use.

### From GitHub

To try a commit that is not released yet, install from GitHub. The package builds itself on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-client
pnpm add github:se7enxweb/exponentialcms-query
yarn add @exponentialcms/query@github:se7enxweb/exponentialcms-query
bun add github:se7enxweb/exponentialcms-query
```

Pin a commit for reproducible builds: `github:se7enxweb/exponentialcms-query#<commit>`.

## Runtimes

| Runtime | Version | Tested in CI | Notes |
|---|---|---|---|
| Node.js | 20, 22, 24 | yes, every push | |
| Bun | 1.x | yes, every push (runtime cases over HTTP) | pure TypeScript, no runtime APIs beyond `AbortSignal` |
| Deno | 2.x | yes, every push (runtime cases over HTTP) | `import { nodeQuery } from 'npm:@exponentialcms/query'` |
| Cloudflare Workers (workerd) | current | yes, every push (runtime cases over HTTP) | |
| Vercel / Netlify edge, Deno Deploy | current | no | as above |
| Browsers | current Chrome, Edge, Firefox, Safari | no | as above |

"No" means: the package uses nothing a modern JavaScript runtime lacks (string building, `Set`, async generators,
`AbortSignal.throwIfAborted`), but CI does not run there. Report a problem on one of them as a bug.

## Module formats

| Import | Resolves to |
|---|---|
| `import { nodeQuery } from '@exponentialcms/query'` | `dist/esm/index.js`, typed by `dist/esm/index.d.ts` |
| `const { nodeQuery } = require('@exponentialcms/query')` | `dist/cjs/index.js`, typed by `dist/cjs/index.d.ts` |

`sideEffects: false`: a bundle that imports only `nodeQuery` leaves out the walk.

## TypeScript settings

Works with `moduleResolution` `node16`, `nodenext` or `bundler`, and with `strict` and
`exactOptionalPropertyTypes` (the package is built with both).

## Checking the installation

```bash
node --input-type=module -e "import('@exponentialcms/query').then(m => console.log(m.nodeQuery({ id: 2 }, 'name').document))"
# query ExponentialNode($nodeId: Int) { node(id: $nodeId) { name } }
```

## Related packages

| Package | Adds |
|---|---|
| `@exponentialcms/client` | sends the documents; cache tags, errors, retries, webhooks |
| `@exponentialcms/codegen` | TypeScript types of the site's classes, for the answers |
| `@exponentialcms/datatypes` | value types of every datatype |
| `@exponentialcms/richtext` | rich text fields to HTML, Markdown and text |
