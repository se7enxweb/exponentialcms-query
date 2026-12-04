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

/** The part of a client the walk calls (ExponentialClient of @exponentialcms/client fits). */
export interface RequestClient {
  request<TData = unknown>(document: string, variables?: Record<string, unknown>): Promise<TData>;
}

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

/** A node of the walk: the fields of the selection and the four that are always read. */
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

/** The document of the walk with this selection (checked like every selection of this package). */
export function walkDocument(selection: string): string {
  const checked = checkSelection(selection);
  // a function as the replacement: $& and $' in the selection stay as they are
  return QUERY.replace('SELECTION', () => checked);
}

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

/** All nodes of a walk in one array (it throws, and returns nothing, when the walk does not reach the end). */
export async function collectChildren<T = Record<string, unknown>>(client: RequestClient, options: WalkOptions): Promise<WalkedNode<T>[]> {
  const out: WalkedNode<T>[] = [];
  for await (const node of walkChildren<T>(client, options)) out.push(node);
  return out;
}
