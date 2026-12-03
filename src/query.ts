/**
 * A typed query builder for the GraphQL API of Exponential. It writes documents with variables (never values pasted
 * into the text), so a value from a visitor cannot change the query. Selections are yours: the fields of the
 * content types (`name url ... on ng_article { title }`), checked for balanced braces.
 *
 *   const q = nodeQuery({ urlAlias: 'news' }, 'name url')
 *     .children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url');
 *   const data = await client.request(q.document, q.variables);
 */

export type SortField = 'PATH' | 'PUBLISHED' | 'MODIFIED' | 'SECTION' | 'DEPTH' | 'CLASS_IDENTIFIER' | 'CLASS_NAME' | 'PRIORITY' | 'NAME' | 'NODE_ID';
export type SortOrder = 'ASC' | 'DESC';

/** A node by exactly one of these. */
export type NodeBy = { id: number } | { remoteId: string } | { path: string } | { urlAlias: string };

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

/** Checks a selection: not empty, balanced braces, no operation of its own. */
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

/** A node and, optionally, a list below it. */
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

/** A node by id, remote id, path or URL alias ("" is the root of the siteaccess). */
export function nodeQuery<TData = unknown>(by: NodeBy, selection: string, language?: string): NodeQuery<TData> {
  return new NodeQuery<TData>(by, selection, language);
}

/** The content below a node by its id (the root query children). */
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

/** A search: the built-in search engine (or Solr through ezfind), with filters and facets. */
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
