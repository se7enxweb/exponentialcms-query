# Changelog

## 1.0.0 (not released yet)

- Updated: documentation: a guide per topic (getting started, installation, configuration, authentication, errors and
  retries, caching, SSR/SSG/edge, languages, testing, security, performance, troubleshooting, FAQ, upgrading,
  maintainers, glossary), deep dives on building queries, selections, pagination, search and walking subtrees, an API
  reference generated from TSDoc with an example for every export, and 11 runnable examples against a mock site; CI
  type-checks every code block of the documentation and runs the examples.
- Added: `walkChildren()` and `collectChildren()`: every content below a node, page by page with cursors; an incomplete walk throws.
- Added: `nodeQuery()` with `.children()`, `childrenQuery()`, `searchQuery()`, `checkSelection()`.
