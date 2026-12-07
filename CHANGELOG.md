# Changelog

## Unreleased

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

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
