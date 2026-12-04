/**
 * Walks every content below a node, page by page with cursors, for content loaders of static site generators
 * (Gatsby, Eleventy, VitePress, Docusaurus, Astro):
 *
 *   for await (const node of walkChildren(client, { parentId: 556, depth: 3, selection: 'name url' })) { ... }
 *
 * Every node carries id, remoteId, modified and location { id } besides the selection. A walk that cannot reach the
 * end (a page without a cursor, a repeated cursor, more than maxPages pages) throws: the caller has then seen only a
 * part, and must not delete what it did not see.
 */

import { checkSelection, type SortField, type SortOrder } from './query.js';

/**
 * The part of a client the walk calls: `request(document, variables)` that returns the data and throws on errors.
 * `ExponentialClient` of `@exponentialcms/client` fits as it is.
 *
 * @example
 * ```ts
 * import { collectChildren, type RequestClient } from '@exponentialcms/query';
 *
 * const viaFetch: RequestClient = {
 *   async request<T>(document: string, variables?: Record<string, unknown>): Promise<T> {
 *     const response = await fetch('https://www.example.com/api/graphql', {
 *       method: 'POST',
 *       headers: { 'Content-Type': 'application/json' },
 *       body: JSON.stringify({ query: document, variables }),
 *     });
 *     const answer = (await response.json()) as { data: T; errors?: unknown[] };
 *     if (answer.errors) throw new Error(JSON.stringify(answer.errors));
 *     return answer.data;
 *   },
 * };
 * const all = await collectChildren(viaFetch, { parentId: 2, selection: 'name' });
 * ```
 */
export interface RequestClient {
  request<TData = unknown>(document: string, variables?: Record<string, unknown>): Promise<TData>;
}

/**
 * The options of {@link walkChildren} and {@link collectChildren}. `parentId` and `selection` are required;
 * `depth` (1), `pageSize` (100) and `maxPages` (10 000) must be positive integers; `sortField`/`sortOrder` default to
 * `PATH`/`ASC`; `signal` is checked before each request.
 *
 * @example
 * ```ts
 * import type { WalkOptions } from '@exponentialcms/query';
 *
 * const options: WalkOptions = {
 *   parentId: 2,
 *   selection: 'name urlAlias',
 *   classes: ['ng_article'],
 *   depth: 5,
 *   pageSize: 100,
 *   language: 'eng-US',
 *   sortField: 'PATH',
 *   sortOrder: 'ASC',
 *   maxPages: 1_000,
 *   signal: AbortSignal.timeout(60_000),
 * };
 * ```
 */
export interface WalkOptions {
  /** The node the content is below. */
  parentId: number;
  /** The fields of each content (id, remoteId, modified and location { id } are always read). */
  selection: string;
  classes?: string[];
  /** 1 (the default): the children; more: the subtree that deep. */
  depth?: number;
  /** At most this many per request. Default 100. */
  pageSize?: number;
  language?: string;
  sortField?: SortField;
  sortOrder?: SortOrder;
  /** A walk of more pages than this throws. Default 10 000. */
  maxPages?: number;
  signal?: AbortSignal;
}

/**
 * A node of a walk: the fields of your selection plus the four the walk always reads, `id` (the content object
 * id), `remoteId`, `modified` and `location { id }` (the node it was found at).
 *
 * @example
 * ```ts
 * import { walkChildren, type WalkedNode } from '@exponentialcms/query';
 *
 * const nodes: WalkedNode<{ name: string }>[] = [];
 * for await (const node of walkChildren<{ name: string }>(client, { parentId: 2, selection: 'name' })) nodes.push(node);
 * nodes.map((n) => `${n.id}@${n.location?.id}: ${n.name} (${n.modified})`);
 * ```
 */
export type WalkedNode<T = Record<string, unknown>> = T & {
  id: number;
  remoteId: string | null;
  modified: string | null;
  location: { id: number } | null;
};

const QUERY = `query ExponentialWalkChildren($parentId: Int!, $classes: [String!], $depth: Int, $first: Int, $after: String, $language: String, $sortField: ContentSortField, $sortOrder: SortOrder) {
  children(parentId: $parentId, classes: $classes, depth: $depth, first: $first, after: $after, language: $language, sortField: $sortField, sortOrder: $sortOrder) {
    pageInfo { hasNextPage endCursor }
    nodes { id remoteId modified location { id } SELECTION }
  }
}`;

interface Page<T> {
  children: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: WalkedNode<T>[] } | null;
}

/**
 * The GraphQL document {@link walkChildren} sends, with your selection (checked by `checkSelection`). Useful to
 * store the walk as a persisted query.
 *
 * @param selection - The fields of each node.
 *
 * @example
 * ```ts
 * import { walkDocument } from '@exponentialcms/query';
 *
 * const document = walkDocument('name urlAlias');
 * // query ExponentialWalkChildren($parentId: Int!, ...) { children(...) { pageInfo { ... } nodes { id remoteId modified location { id } name urlAlias } } }
 * ```
 */
export function walkDocument(selection: string): string {
  const checked = checkSelection(selection);
  // a function as the replacement: $& and $' in the selection stay as they are
  return QUERY.replace('SELECTION', () => checked);
}

/**
 * Walks every content below a node, page by page with cursors (`first`/`after`), for content loaders of static
 * site generators. It yields each node once. A walk that cannot reach the end **throws** instead of stopping
 * quietly: the parent cannot be read, a page lacks `nodes` or `pageInfo`, a node has no id, the same content comes
 * twice at the same place, `hasNextPage` is missing, a next page has no cursor, a cursor repeats, or there are more
 * than `maxPages` pages. A caller that saw a throw has seen only a part and must not delete what it did not see.
 *
 * @param client - Anything with `request(document, variables)`.
 * @param options - See {@link WalkOptions}.
 * @throws TypeError for an invalid `parentId`, `pageSize`, `depth`, `maxPages` or selection (at the first `next()`).
 * @throws Error when the walk cannot reach the end; the signal's reason when it aborts.
 *
 * @example
 * ```ts
 * import { walkChildren } from '@exponentialcms/query';
 *
 * for await (const node of walkChildren<{ name: string; url: string }>(client, { parentId: 556, depth: 3, classes: ['ng_article'], selection: 'name url' })) {
 *   console.log(node.location?.id, node.name, node.url);
 * }
 * ```
 */
export async function* walkChildren<T = Record<string, unknown>>(client: RequestClient, options: WalkOptions): AsyncGenerator<WalkedNode<T>, void, undefined> {
  if (!Number.isInteger(options.parentId) || options.parentId < 1) {
    throw new TypeError('parentId is a node id (a positive integer)');
  }
  const pageSize = options.pageSize ?? 100;
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new TypeError('pageSize is a positive integer');
  }
  const depth = options.depth ?? 1;
  if (!Number.isInteger(depth) || depth < 1) {
    throw new TypeError('depth is a positive integer');
  }
  const maxPages = options.maxPages ?? 10_000;
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    throw new TypeError('maxPages is a positive integer');
  }
  const document = walkDocument(options.selection);
  const cursors = new Set<string>();
  const seen = new Set<string>();
  let after: string | null = null;
  for (let pages = 1; ; pages++) {
    options.signal?.throwIfAborted();
    const variables: Record<string, unknown> = {
      parentId: options.parentId,
      depth,
      first: pageSize,
      sortField: options.sortField ?? 'PATH',
      sortOrder: options.sortOrder ?? 'ASC',
    };
    if (options.classes) variables['classes'] = options.classes;
    if (options.language) variables['language'] = options.language;
    if (after) variables['after'] = after;
    const page: Page<T> = await client.request<Page<T>>(document, variables);
    if (!page.children) {
      throw new Error(`exponential: node ${options.parentId} cannot be read`);
    }
    const { nodes, pageInfo } = page.children;
    if (!Array.isArray(nodes) || !pageInfo) {
      throw new Error('exponential: a page of the walk has no nodes or no pageInfo');
    }
    for (const node of nodes) {
      // a loader deletes by id what it did not see: every node must come exactly once
      if (!node || typeof node.id !== 'number') throw new Error('exponential: a page of the walk holds an empty node');
      const key = `${node.id}:${node.location?.id ?? ''}`;
      if (seen.has(key)) throw new Error(`exponential: content ${node.id} came twice at the same place (the tree changed during the walk)`);
      seen.add(key);
      yield node;
    }
    const { hasNextPage, endCursor } = pageInfo;
    if (hasNextPage === false) return;
    if (hasNextPage !== true) throw new Error('exponential: a page of the walk does not say whether there is a next one');
    if (!endCursor) throw new Error('exponential: the server said there is a next page but gave no cursor');
    if (cursors.has(endCursor)) throw new Error(`exponential: the server repeated the cursor ${endCursor}`);
    if (pages >= maxPages) throw new Error(`exponential: more than ${maxPages} pages below node ${options.parentId}`);
    cursors.add(endCursor);
    after = endCursor;
  }
}

/**
 * All nodes of a {@link walkChildren} walk in one array. It throws, and returns nothing, when the walk does not
 * reach the end, so a loader can safely delete what is not in the array.
 *
 * @param client - Anything with `request(document, variables)`.
 * @param options - See {@link WalkOptions}.
 *
 * @example
 * ```ts
 * import { collectChildren } from '@exponentialcms/query';
 *
 * const articles = await collectChildren<{ name: string }>(client, { parentId: 2, depth: 4, classes: ['ng_article'], selection: 'name' });
 * const liveIds = new Set(articles.map((a) => a.id));
 * ```
 */
export async function collectChildren<T = Record<string, unknown>>(client: RequestClient, options: WalkOptions): Promise<WalkedNode<T>[]> {
  const out: WalkedNode<T>[] = [];
  for await (const node of walkChildren<T>(client, options)) out.push(node);
  return out;
}
