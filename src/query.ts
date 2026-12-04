/**
 * A typed query builder for the GraphQL API of Exponential. It writes documents with variables (never values pasted
 * into the text), so a value from a visitor cannot change the query. Selections are yours: the fields of the
 * content types (`name url ... on ng_article { title }`), checked for balanced braces.
 *
 *   const q = nodeQuery({ urlAlias: 'news' }, 'name url')
 *     .children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url');
 *   const data = await client.request(q.document, q.variables);
 */

/**
 * The fields a list or search can be sorted by (the GraphQL enum `ContentSortField`). Without a `sortField` the
 * server uses the sorting of the parent location.
 *
 * @example
 * ```ts
 * import { childrenQuery, type SortField } from '@exponentialcms/query';
 *
 * const field: SortField = 'PUBLISHED';
 * const q = childrenQuery(2, { sortField: field, sortOrder: 'DESC', limit: 10 }, 'name url');
 * ```
 */
export type SortField = 'PATH' | 'PUBLISHED' | 'MODIFIED' | 'SECTION' | 'DEPTH' | 'CLASS_IDENTIFIER' | 'CLASS_NAME' | 'PRIORITY' | 'NAME' | 'NODE_ID';
/**
 * The direction of a sort: `ASC` (the server's default) or `DESC`.
 *
 * @example
 * ```ts
 * import { childrenQuery, type SortOrder } from '@exponentialcms/query';
 *
 * const order: SortOrder = 'DESC';
 * const newest = childrenQuery(2, { sortField: 'PUBLISHED', sortOrder: order, limit: 5 }, 'name');
 * ```
 */
export type SortOrder = 'ASC' | 'DESC';

/**
 * How a node is found: by exactly one of its node `id`, the `remoteId` of its location, its `path` string
 * (`/1/2/556/`) or its `urlAlias` (`''` or `'/'` is the root of the siteaccess). Two keys, or another key, make
 * {@link nodeQuery} throw a `TypeError`.
 *
 * @example
 * ```ts
 * import { nodeQuery, type NodeBy } from '@exponentialcms/query';
 *
 * const byAlias: NodeBy = { urlAlias: 'about/company' };
 * const byId: NodeBy = { id: 868 };
 * const q = nodeQuery(byAlias, 'name url');
 * ```
 */
export type NodeBy = { id: number } | { remoteId: string } | { path: string } | { urlAlias: string };

/**
 * The arguments of a list (`children` of the root, of a node): which classes, how sorted, how deep, which page
 * (`limit`/`offset` or the cursors `first`/`after`, which win when both are given) and in which language. Every value
 * becomes a GraphQL variable with the prefix `list`; `undefined` values are left out. An unknown key throws a
 * `TypeError` when the query is built.
 *
 * @example
 * ```ts
 * import { childrenQuery, type ListArgs } from '@exponentialcms/query';
 *
 * const args: ListArgs = {
 *   classes: ['ng_article'],
 *   sortField: 'PUBLISHED',
 *   sortOrder: 'DESC',
 *   depth: 3,          // the subtree three levels deep
 *   first: 20,         // cursor pagination
 *   language: 'ger-DE',
 * };
 * const q = childrenQuery(556, args, 'name url');
 * ```
 */
export interface ListArgs {
  classes?: string[];
  sortField?: SortField;
  sortOrder?: SortOrder;
  /** 1 (the default): the children; more: the subtree that deep. */
  depth?: number;
  limit?: number;
  offset?: number;
  /** Cursor pagination instead of limit and offset. */
  first?: number;
  after?: string;
  language?: string;
}

/**
 * The arguments of a search: a `text`, filters (`classes`, `subtree` node ids, `sections`, `publishedAfter` and
 * `publishedBefore` as ISO 8601), `facets`, paging and `language`. A search needs a non-blank text or at least one
 * filter. Every value becomes a variable with the prefix `search`.
 *
 * @example
 * ```ts
 * import { searchQuery, type SearchArgs } from '@exponentialcms/query';
 *
 * const args: SearchArgs = {
 *   text: 'mobility',
 *   classes: ['ng_article'],
 *   subtree: [556],
 *   publishedAfter: '2026-01-01T00:00:00Z',
 *   facets: ['class', 'year'],
 *   limit: 20,
 * };
 * const q = searchQuery(args, 'name url');
 * ```
 */
export interface SearchArgs {
  text?: string;
  classes?: string[];
  subtree?: number[];
  sections?: number[];
  /** ISO 8601. */
  publishedAfter?: string;
  publishedBefore?: string;
  facets?: string[];
  limit?: number;
  offset?: number;
  first?: number;
  after?: string;
  language?: string;
}

/**
 * A built query: the GraphQL `document` and its `variables`, ready for any client. `__data` only carries the type
 * of the answer for the compiler; it never exists at run time.
 *
 * @example
 * ```ts
 * import { childrenQuery, type BuiltQuery } from '@exponentialcms/query';
 *
 * type Teasers = { children: { nodes: { name: string; url: string }[] } };
 * const q: BuiltQuery<Teasers> = childrenQuery<Teasers>(556, { first: 5 }, 'name url', false);
 * const data = await client.request<NonNullable<typeof q.__data>>(q.document, q.variables);
 * data.children.nodes[0]?.name;
 * ```
 */
export interface BuiltQuery<TData = unknown> {
  document: string;
  variables: Record<string, unknown>;
  /** The type of the answer, for client.request<typeof q.__data>() (never set at run time). */
  readonly __data?: TData;
}

const LIST_TYPES: Record<keyof ListArgs, string> = {
  classes: '[String!]',
  sortField: 'ContentSortField',
  sortOrder: 'SortOrder',
  depth: 'Int',
  limit: 'Int',
  offset: 'Int',
  first: 'Int',
  after: 'String',
  language: 'String',
};

const SEARCH_TYPES: Record<keyof SearchArgs, string> = {
  text: 'String',
  classes: '[String!]',
  subtree: '[Int!]',
  sections: '[Int!]',
  publishedAfter: 'String',
  publishedBefore: 'String',
  facets: '[String!]',
  limit: 'Int',
  offset: 'Int',
  first: 'Int',
  after: 'String',
  language: 'String',
};

/**
 * Checks a selection (the fields between the braces) and returns it trimmed: it must name at least one field, have
 * balanced braces, hold no comment, block string or unclosed string, and not start an operation of its own. Every
 * builder of this package runs it on each selection. A selection is code you write, never visitor input.
 *
 * @param selection - Fields of the schema: `'name url ... on ng_article { title }'`.
 * @returns The trimmed selection.
 * @throws TypeError when the selection is refused.
 *
 * @example
 * ```ts
 * import { checkSelection } from '@exponentialcms/query';
 *
 * checkSelection(' name ... on ng_article { title } ');  // 'name ... on ng_article { title }'
 * checkSelection('name } mutation { x }');               // throws TypeError
 * ```
 */
export function checkSelection(selection: string): string {
  const text = selection.trim();
  if (text === '') {
    throw new TypeError('A selection names at least one field');
  }
  // block strings and comments could hide braces (a comment runs to the end of the one-line document)
  if (text.includes('"""')) {
    throw new TypeError('A selection may not hold a block string');
  }
  const stripped = text.replace(/"(?:\\.|[^"\\\n])*"/g, '""');
  if (stripped.includes('#') || /"/.test(stripped.replace(/""/g, ''))) {
    throw new TypeError('A selection may not hold a comment or an unclosed string');
  }
  let depth = 0;
  for (const char of stripped) {
    if (char === '{') depth++;
    if (char === '}') depth--;
    if (depth < 0) break;
  }
  if (depth !== 0) {
    throw new TypeError('The selection has unbalanced braces');
  }
  if (/^\s*(query|mutation|subscription|fragment)\b/.test(text)) {
    throw new TypeError('A selection is fields, not an operation');
  }
  return text;
}

class Variables {
  readonly declarations: string[] = [];
  readonly values: Record<string, unknown> = {};

  add(prefix: string, name: string, type: string, value: unknown): string {
    const variable = `${prefix}${name[0]?.toUpperCase() ?? ''}${name.slice(1)}`;
    this.declarations.push(`$${variable}: ${type}`);
    this.values[variable] = value;
    return `${name}: $${variable}`;
  }
}

function args<T extends object>(vars: Variables, prefix: string, given: T, types: Record<string, string>): string {
  const out: string[] = [];
  for (const [name, value] of Object.entries(given)) {
    if (value === undefined) continue;
    const type = Object.prototype.hasOwnProperty.call(types, name) ? types[name] : undefined;
    if (!type) throw new TypeError(`Not an argument: ${name}`);
    out.push(vars.add(prefix, name, type, value));
  }
  return out.length ? `(${out.join(', ')})` : '';
}

function nodeArgs(vars: Variables, by: NodeBy, language: string | undefined): string {
  const keys = Object.keys(by);
  if (keys.length !== 1) throw new TypeError('A node is found by exactly one of id, remoteId, path and urlAlias');
  const key = keys[0] as 'id' | 'remoteId' | 'path' | 'urlAlias';
  if (!['id', 'remoteId', 'path', 'urlAlias'].includes(key)) {
    throw new TypeError('A node is found by exactly one of id, remoteId, path and urlAlias');
  }
  const parts = [vars.add('node', key, key === 'id' ? 'Int' : 'String', (by as Record<string, unknown>)[key])];
  if (language !== undefined) parts.push(vars.add('node', 'language', 'String', language));
  return `(${parts.join(', ')})`;
}

const LIST_FIELDS = (selection: string, withTotal: boolean): string =>
  `${withTotal ? 'totalCount ' : ''}pageInfo { hasNextPage endCursor } nodes { ${checkSelection(selection)} }`;

/**
 * A query for one node and, optionally, a list below it. Make it with {@link nodeQuery}. It is immutable:
 * `children()` returns a new query. `document` and `variables` build the query each time they are read (an unknown
 * list argument throws then).
 *
 * @throws TypeError when `by` has not exactly one known key, or the selection is refused.
 *
 * @example
 * ```ts
 * import { NodeQuery } from '@exponentialcms/query';
 *
 * const page = new NodeQuery<{ node: { name: string } | null }>({ urlAlias: 'news' }, 'name');
 * const withList = page.children({ classes: ['ng_article'], first: 10 }, 'name url');
 * const data = await client.request(withList.document, withList.variables);
 * ```
 */
export class NodeQuery<TData = unknown> implements BuiltQuery<TData> {
  private list: { args: ListArgs; selection: string; total: boolean } | null = null;

  constructor(
    private readonly by: NodeBy,
    private readonly selection: string,
    private readonly language?: string,
  ) {
    if (Object.keys(by).length !== 1 || !['id', 'remoteId', 'path', 'urlAlias'].includes(Object.keys(by)[0] ?? '')) {
      throw new TypeError('A node is found by exactly one of id, remoteId, path and urlAlias');
    }
    checkSelection(selection);
  }

  /** The content below the node (depth 1: the children), with totalCount unless total is false. */
  children<TChildren = unknown>(listArgs: ListArgs, selection: string, total = true): NodeQuery<TData & { children: TChildren }> {
    checkSelection(selection);
    // a new query: the one it was made from stays as it was
    const next = new NodeQuery<TData & { children: TChildren }>(this.by, this.selection, this.language);
    next.list = { args: { ...listArgs }, selection, total };
    return next;
  }

  get built(): { document: string; variables: Record<string, unknown> } {
    const vars = new Variables();
    const node = nodeArgs(vars, this.by, this.language);
    const children = this.list ? ` children${args(vars, 'list', this.list.args, LIST_TYPES)} { ${LIST_FIELDS(this.list.selection, this.list.total)} }` : '';
    const declarations = vars.declarations.length ? `(${vars.declarations.join(', ')})` : '';
    return { document: `query ExponentialNode${declarations} { node${node} { ${checkSelection(this.selection)}${children} } }`, variables: vars.values };
  }

  get document(): string {
    return this.built.document;
  }

  get variables(): Record<string, unknown> {
    return this.built.variables;
  }
}

/**
 * A query for a node by id, remote id, path or URL alias, with your selection, optionally in a language. Chain
 * `.children(listArgs, selection, total?)` for a list below it in the same request.
 *
 * @param by - Exactly one of `id`, `remoteId`, `path`, `urlAlias`.
 * @param selection - The fields of the node.
 * @param language - A translation to read (`ger-DE`); the siteaccess's choice when the node has none.
 * @returns A {@link NodeQuery}.
 *
 * @example
 * ```ts
 * import { nodeQuery } from '@exponentialcms/query';
 *
 * const news = nodeQuery({ urlAlias: 'news' }, 'name url')
 *   .children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url ... on ng_article { title }');
 * const data = await client.request(news.document, news.variables);
 * ```
 */
export function nodeQuery<TData = unknown>(by: NodeBy, selection: string, language?: string): NodeQuery<TData> {
  return new NodeQuery<TData>(by, selection, language);
}

/**
 * A query for the content below a node by its id (the root query `children`), without the node's own fields. The
 * answer has `totalCount` (unless `total` is `false`), `pageInfo { hasNextPage endCursor }` and `nodes`.
 *
 * @param parentId - The node id of the parent.
 * @param listArgs - See {@link ListArgs}; `{}` for none.
 * @param selection - The fields of each item.
 * @param total - Ask for `totalCount` (one count query on the server). Default `true`.
 *
 * @example
 * ```ts
 * import { childrenQuery } from '@exponentialcms/query';
 *
 * const q = childrenQuery(2, { depth: 2, classes: ['ng_article'], limit: 10, offset: 10 }, 'name url', false);
 * const { children } = await client.request<{ children: { nodes: { name: string }[] } }>(q.document, q.variables);
 * ```
 */
export function childrenQuery<TData = unknown>(parentId: number, listArgs: ListArgs, selection: string, total = true): BuiltQuery<TData> {
  const vars = new Variables();
  const parent = vars.add('list', 'parentId', 'Int!', parentId);
  const rest = args(vars, 'list', listArgs, LIST_TYPES);
  const allArgs = rest ? `(${parent}, ${rest.slice(1, -1)})` : `(${parent})`;
  return {
    document: `query ExponentialChildren(${vars.declarations.join(', ')}) { children${allArgs} { ${LIST_FIELDS(selection, total)} } }`,
    variables: vars.values,
  };
}

/**
 * A search with the site's search engine (the built-in one, or Solr through ezfind): text, filters, facets and
 * paging. The answer has `totalCount`, `engine`, `facets { field values { value name count } }` when facets were
 * asked for, `pageInfo` and `nodes`.
 *
 * @param searchArgs - See {@link SearchArgs}.
 * @param selection - The fields of each hit.
 * @throws TypeError without a non-blank text and without any filter.
 *
 * @example
 * ```ts
 * import { searchQuery } from '@exponentialcms/query';
 *
 * const q = searchQuery({ text: 'mobility', classes: ['ng_article'], facets: ['class'], limit: 20 }, 'name url');
 * const { search } = await client.request<{ search: { totalCount: number; nodes: { name: string }[] } }>(q.document, q.variables);
 * ```
 */
export function searchQuery<TData = unknown>(searchArgs: SearchArgs, selection: string): BuiltQuery<TData> {
  const { text, classes, subtree, sections, publishedAfter, publishedBefore } = searchArgs;
  if (!text?.trim() && !classes?.length && !subtree?.length && !sections?.length && !publishedAfter && !publishedBefore) {
    throw new TypeError('A search needs a text or a filter');
  }
  const vars = new Variables();
  const all = args(vars, 'search', searchArgs, SEARCH_TYPES);
  const facets = searchArgs.facets?.length ? ' facets { field values { value name count } }' : '';
  return {
    document: `query ExponentialSearch(${vars.declarations.join(', ')}) { search${all} { totalCount engine${facets} pageInfo { hasNextPage endCursor } nodes { ${checkSelection(selection)} } } }`,
    variables: vars.values,
  };
}
