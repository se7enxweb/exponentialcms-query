# Maintainer guide

**What this is.** How `@exponentialcms/query` is built, tested, documented and released: architecture, build, CI, how
to add an argument, a field or a builder, how to follow the server's schema, and the release checklist. **When to use
it.** Before your first pull request and before every release.

Quick example, the full local check that CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts   the public API: every export, nothing else
  query.ts   SortField, SortOrder, NodeBy, ListArgs, SearchArgs, BuiltQuery; checkSelection; the Variables
             collector; nodeQuery/NodeQuery, childrenQuery, searchQuery
  walk.ts    RequestClient, WalkOptions, WalkedNode; walkDocument, walkChildren, collectChildren
test/        unit tests (node:test): exact documents, refusals, walk failures
contract/    the documents against a real demo site
examples/    runnable examples; _mock/ holds the mock site and its content tree
scripts/     build, tests, docs and examples tooling
docs/        these documents; api-reference.md is generated
```

How a document is built: a `Variables` collector gets each argument with a prefix (`node`, `list`, `search`), declares
`$<prefix><Name>: <Type>` and keeps the value; `args()` maps an arguments object through a type table
(`LIST_TYPES`, `SEARCH_TYPES`) and refuses unknown keys; the builder joins the declarations, the arguments and the
checked selection into one line with a fixed operation name.

Design rules:

- **No runtime dependencies, no I/O** in builders; only the walk calls a client, and only the one it is given.
- **Values are always variables**, typed by the tables.
- **Selections are checked** with `checkSelection` everywhere a selection enters a document.
- **Walks never end quietly**: every doubt is an error.
- **Stable documents**: same argument names, same text (persisted queries depend on it). Changing the text of a
  document is a minor change at least, and must be noted in the changelog.

## Build and scripts

| Script | Does |
|---|---|
| `npm run build` | ESM and CommonJS builds into `dist/` |
| `npm run typecheck` | `tsc --noEmit` over `src`, `test`, `contract` |
| `npm run lint` | ESLint, typescript-eslint strict |
| `npm test` | unit tests |
| `npm run test:contract` | contract tests; needs `EXPONENTIAL_CONTRACT_URL` |
| `npm run docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `npm run docs:check` | fails on a stale API reference or an export without TSDoc/`@example`; type-checks every code block of README, docs and example READMEs against the built package |
| `npm run examples` | compiles and runs every example against the mock |

`docs:check` and `examples` import `@exponentialcms/query` by name, which resolves to `dist/`: build first. They also
use `@exponentialcms/client`, a development dependency pinned to a commit of its repository.

Run builds niced and one at a time on shared hosts: `nice -n 15 npm run build`.

## CI

| Job | When | Runs |
|---|---|---|
| `check` (Node 20, 22, 24) | push to `main`, pull requests, weekly, manual | lint, typecheck, test, build, docs:check, examples, pack --dry-run |
| `contract-demo` | push, weekly, manual | a demo site in a container (`scripts/demo-site.sh`), then `test:contract` |

## Documentation rules

- Every export has a TSDoc summary and an `@example` with a ` ```ts ` block (enforced).
- `docs/api-reference.md` is generated; never edit it by hand.
- Every Markdown code block names its language; TypeScript blocks compile against the built package and may use the
  ambient `client`, `request`, `url` and `revalidateTag` of `scripts/doc-globals.d.ts`.
- Pages open with **What this is / When to use it** and a quick example; terms follow [glossary.md](glossary.md).
- `exponential-background.md`, `glossary.md` and `upgrading.md` are shared by every `@exponentialcms/*` package: change
  them in all of them.

## Adding things

### A list or search argument the server added

1. Add the field to `ListArgs` or `SearchArgs` with a TSDoc comment.
2. Add its GraphQL type to `LIST_TYPES` or `SEARCH_TYPES` (the compiler insists: the tables are typed by the keys).
3. If `walkChildren` should pass it, add it to the walk's `QUERY` and variables (this changes the walk document: note it).
4. Test the exact document in `test/query.test.ts`.
5. Document it in [configuration.md](configuration.md) and the deep dive; teach the mock (`examples/_mock/tree.ts`).

### A new sort field

Add it to `SortField`, to the tables in [configuration.md](configuration.md) and to the mock's `SORT` map.

### A field every walked node should carry

Add it to the `nodes { ... }` of the walk's `QUERY` and to `WalkedNode`. Every walk then reads it: weigh the cost.

### A new datatype or content field

Nothing to do here: selections are free text, so new fields of the schema work at once. Datatype value types belong in
`@exponentialcms/datatypes`, class types in `@exponentialcms/codegen`. Update the shared datatype table of
[exponential-background.md](exponential-background.md).

### A new builder

1. Write it in `query.ts` with the `Variables` collector, a type table, `checkSelection` on every selection, and a fixed
   operation name `Exponential<Name>`.
2. Export it from `index.ts`, with TSDoc and an `@example`.
3. Unit test the exact document; add it to the contract test.
4. Add an example, a section in [building-queries.md](building-queries.md), the mock's handler, and a changelog line.

## Following the server's schema

The builders target these root fields of the server's schema: `node`, `children`, `search`. When the server changes
them (new arguments, new enum values):

1. read the server's `doc/eng-us/features/6.0/graphql.md` and its schema (`./console exp:graphql:schema`);
2. update the types and tables as above;
3. run the contract tests against a demo site of that server version (CI does weekly against the `edge` image).

There is no generated code in this package; "regenerating" means updating the type tables by hand, guarded by the
contract tests.

## Release checklist

Releases are made by a maintainer, by hand. **A published version is permanent**: never changed, replaced or
withdrawn, on npm or as a git tag. A mistake is fixed by the next version.

1. Choose the version by [upgrading.md](upgrading.md). Check what exists first:
   `git fetch --tags && git tag -l 'v*' --sort=version:refname | tail -5` and `npm view @exponentialcms/query versions`.
2. Update `version` in `package.json` and the `CHANGELOG.md` heading with the date, in one commit.
3. On a clean checkout: `npm ci` and the full check; CI green on `main`, contract tests included.
4. `npm pack` and inspect: `dist/`, `src/`, `docs/`, `README.md`, `LICENSE`, `CHANGELOG.md`; no `build-*`.
5. Tag `v<version>`, push the tag, publish with the maintainers' credentials, create the GitHub release.
6. Never move, delete or re-create a tag; never re-publish a version.
7. Raise the range in the packages that depend on this one (framework packages) in their own releases.
