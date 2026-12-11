# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Added: Runtime cases (test/runtime/cases.mjs) that send the built queries and a whole walk over real HTTP, with
  aborts and timeouts, in Node.js, Bun, Deno and Cloudflare Workers (workerd); CI runs them on every push, and the
  README says so.
- Updated: The README follows the common layout of the packages: install, quick start, API reference,
  configuration, errors, runtime compatibility, security, related packages, documentation and contributing; it names
  what the server needs (Exponential 6.0.15 or later with the GraphQL API on).
- Updated: The release gates block CI from now on.
- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Updated: documentation: a guide per topic (getting started, installation, configuration, authentication, errors and
  retries, caching, SSR/SSG/edge, languages, testing, security, performance, troubleshooting, FAQ, upgrading,
  maintainers, glossary), deep dives on building queries, selections, pagination, search and walking subtrees, an API
  reference generated from TSDoc with an example for every export, and 11 runnable examples against a mock site; CI
  type-checks every code block of the documentation and runs the examples.
- Added: `walkChildren()` and `collectChildren()`: every content below a node, page by page with cursors; an incomplete walk throws.
- Added: `nodeQuery()` with `.children()`, `childrenQuery()`, `searchQuery()`, `checkSelection()`.
