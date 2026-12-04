/**
 * A small content tree for the examples, and handlers that answer the four documents of @exponentialcms/query
 * (ExponentialNode, ExponentialChildren, ExponentialSearch, ExponentialWalkChildren) from it the way the server does:
 * by the variables, with depth, classes, sorting, limit/offset, first/after cursors, languages, totalCount, pageInfo
 * and facets. The mock does not read the selection: it returns every field of a content, so assert on fields you
 * selected only. Copy it into your own tests if it helps.
 */
import { mockSite, type MockHandler, type MockSite } from './site.js';

export interface DemoContent {
  id: number;
  nodeId: number;
  parentNodeId: number;
  remoteId: string;
  name: string;
  classIdentifier: string;
  published: string;
  modified: string;
  priority: number;
  sectionId: number;
  urlAlias: string;
  translations: Record<string, string>;
}

const c = (id: number, nodeId: number, parentNodeId: number, name: string, classIdentifier: string, urlAlias: string, published: string, de?: string): DemoContent => ({
  id,
  nodeId,
  parentNodeId,
  remoteId: `remote-${id}`,
  name,
  classIdentifier,
  published,
  modified: published,
  priority: nodeId,
  sectionId: 1,
  urlAlias,
  translations: de ? { 'eng-US': name, 'ger-DE': de } : { 'eng-US': name },
});

/** Home (node 2) > Fitness (556) > three articles; Healthy eating (557) > two articles; Recipes (558) > one recipe. */
export const tree: DemoContent[] = [
  c(58, 2, 1, 'Fit & Healthy', 'frontpage', '', '2026-01-01T09:00:00+00:00', 'Fit & Gesund'),
  c(312, 556, 2, 'Fitness', 'folder', 'fitness', '2026-01-02T09:00:00+00:00', 'Fitness'),
  c(313, 557, 2, 'Healthy eating', 'folder', 'healthy-eating', '2026-01-03T09:00:00+00:00', 'Gesund essen'),
  c(314, 558, 2, 'Recipes', 'folder', 'recipes', '2026-01-04T09:00:00+00:00'),
  c(401, 868, 556, 'Ten minutes of mobility', 'ng_article', 'fitness/ten-minutes-of-mobility', '2026-03-10T08:00:00+00:00', 'Zehn Minuten Mobilität'),
  c(402, 869, 556, 'Running in the rain', 'ng_article', 'fitness/running-in-the-rain', '2026-04-11T08:00:00+00:00'),
  c(403, 870, 556, 'Stretching after work', 'ng_article', 'fitness/stretching-after-work', '2026-05-12T08:00:00+00:00'),
  c(404, 871, 557, 'Breakfast that lasts', 'ng_article', 'healthy-eating/breakfast-that-lasts', '2026-02-13T08:00:00+00:00'),
  c(405, 872, 557, 'Mobility food', 'ng_article', 'healthy-eating/mobility-food', '2025-11-14T08:00:00+00:00'),
  c(406, 873, 558, 'Green lentil soup', 'ng_recipe', 'recipes/green-lentil-soup', '2026-06-15T08:00:00+00:00'),
];

function view(item: DemoContent, language: unknown): Record<string, unknown> {
  const lang = typeof language === 'string' && item.translations[language] ? language : 'eng-US';
  return {
    id: item.id,
    remoteId: item.remoteId,
    name: item.translations[lang] ?? item.name,
    classIdentifier: item.classIdentifier,
    published: item.published,
    modified: item.modified,
    language: lang,
    languages: Object.keys(item.translations),
    urlAlias: item.urlAlias,
    url: '/' + item.urlAlias,
    location: { id: item.nodeId },
  };
}

function depthBelow(item: DemoContent, parentNodeId: number): number {
  let depth = 0;
  let current: DemoContent | undefined = item;
  while (current) {
    depth++;
    if (current.parentNodeId === parentNodeId) return depth;
    const parent: number = current.parentNodeId;
    current = tree.find((t) => t.nodeId === parent);
  }
  return 0;
}

const SORT: Record<string, (a: DemoContent, b: DemoContent) => number> = {
  PATH: (a, b) => a.nodeId - b.nodeId,
  NODE_ID: (a, b) => a.nodeId - b.nodeId,
  PRIORITY: (a, b) => a.priority - b.priority,
  PUBLISHED: (a, b) => a.published.localeCompare(b.published),
  MODIFIED: (a, b) => a.modified.localeCompare(b.modified),
  NAME: (a, b) => a.name.localeCompare(b.name),
  CLASS_IDENTIFIER: (a, b) => a.classIdentifier.localeCompare(b.classIdentifier),
};

const cursorOf = (position: number): string => Buffer.from(`exp:${position}`).toString('base64');
const positionOf = (cursor: string): number => {
  const text = Buffer.from(cursor, 'base64').toString();
  if (!/^exp:\d+$/.test(text)) throw new Error('A cursor this API did not give.');
  return Number(text.slice(4));
};

/** A page of a list, as the server answers `children` and `search`: totalCount, pageInfo, nodes, edges. */
export function page(items: DemoContent[], v: Record<string, unknown>, prefix: 'list' | 'search' | '', language: unknown): Record<string, unknown> {
  const get = (name: string): unknown => v[prefix ? `${prefix}${name[0]?.toUpperCase()}${name.slice(1)}` : name];
  const byPath = (a: DemoContent, b: DemoContent): number => a.nodeId - b.nodeId;
  const sort = SORT[String(get('sortField') ?? 'PATH')] ?? byPath;
  const sorted = [...items].sort(sort);
  if (get('sortOrder') === 'DESC') sorted.reverse();
  const first = get('first') as number | undefined;
  const after = get('after') as string | undefined;
  let start: number;
  let size: number;
  if (first !== undefined || after !== undefined) {
    start = after ? positionOf(after) + 1 : 0;
    size = Math.min(first ?? 25, 100);
  } else {
    start = (get('offset') as number | undefined) ?? 0;
    size = Math.min((get('limit') as number | undefined) ?? 25, 100);
  }
  const slice = sorted.slice(start, start + size);
  return {
    totalCount: sorted.length,
    pageInfo: { hasNextPage: start + size < sorted.length, hasPreviousPage: start > 0, startCursor: slice.length ? cursorOf(start) : null, endCursor: slice.length ? cursorOf(start + slice.length - 1) : null },
    nodes: slice.map((item) => view(item, language)),
    edges: slice.map((item, i) => ({ cursor: cursorOf(start + i), node: view(item, language) })),
  };
}

function below(parentNodeId: number, depth: unknown, classes: unknown): DemoContent[] {
  const max = typeof depth === 'number' ? depth : 1;
  return tree.filter((t) => {
    const d = depthBelow(t, parentNodeId);
    return d >= 1 && d <= max && (!Array.isArray(classes) || classes.includes(t.classIdentifier));
  });
}

function tagsOf(items: DemoContent[], parent?: number): string[] {
  return ['ez-all', ...(parent ? [`pl${parent}`] : []), ...items.flatMap((i) => [`c${i.id}`, `l${i.nodeId}`])];
}

const handlers: Record<string, MockHandler> = {
  ExponentialNode: ({ variables = {} }) => {
    const found = tree.find((t) =>
      'nodeId' in variables ? t.nodeId === variables['nodeId'] :
      'nodeRemoteId' in variables ? t.remoteId === variables['nodeRemoteId'] :
      'nodeUrlAlias' in variables ? t.urlAlias === String(variables['nodeUrlAlias']).replace(/^\/+/, '') :
      'nodePath' in variables ? String(variables['nodePath']).replace(/\/+$/, '').endsWith(`/${t.nodeId}`) : false,
    );
    if (!found) return { data: { node: null }, cacheTags: ['ez-all'] };
    const node = view(found, variables['nodeLanguage']);
    const items = below(found.nodeId, variables['listDepth'], variables['listClasses']);
    if (Object.keys(variables).some((k) => k.startsWith('list'))) node['children'] = page(items, variables, 'list', variables['listLanguage'] ?? variables['nodeLanguage']);
    return { data: { node }, cacheTags: tagsOf([found, ...items], found.nodeId) };
  },
  ExponentialChildren: ({ variables = {} }) => {
    const parent = Number(variables['listParentId']);
    const items = below(parent, variables['listDepth'], variables['listClasses']);
    return { data: { children: page(items, variables, 'list', variables['listLanguage']) }, cacheTags: tagsOf(items, parent) };
  },
  ExponentialWalkChildren: ({ variables = {} }) => {
    const parent = Number(variables['parentId']);
    if (!tree.some((t) => t.nodeId === parent)) return { data: { children: null } };
    const items = below(parent, variables['depth'], variables['classes']);
    return { data: { children: page(items, variables, '', variables['language']) }, cacheTags: tagsOf(items, parent) };
  },
  ExponentialSearch: ({ variables = {} }) => {
    const text = String(variables['searchText'] ?? '').toLowerCase();
    const classes = variables['searchClasses'] as string[] | undefined;
    const subtree = variables['searchSubtree'] as number[] | undefined;
    const after = variables['searchPublishedAfter'] as string | undefined;
    const before = variables['searchPublishedBefore'] as string | undefined;
    const hits = tree.filter(
      (t) =>
        (!text || t.name.toLowerCase().includes(text)) &&
        (!classes || classes.includes(t.classIdentifier)) &&
        (!subtree || subtree.some((s) => depthBelow(t, s) > 0)) &&
        (!after || t.published >= after) &&
        (!before || t.published < before),
    );
    const result = page(hits, variables, 'search', variables['searchLanguage']);
    result['engine'] = 'ezsearch';
    const facets = variables['searchFacets'] as string[] | undefined;
    if (facets?.length) {
      result['facets'] = facets.map((field) => {
        const counts = new Map<string, number>();
        for (const h of hits) {
          const value = field === 'class' ? h.classIdentifier : field === 'year' ? h.published.slice(0, 4) : '';
          if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
        }
        return { field, values: [...counts].map(([value, count]) => ({ value, name: value, count })) };
      });
    }
    return { data: { search: result }, cacheTags: ['ez-all', 'dq', ...hits.map((h) => `c${h.id}`)] };
  },
};

/** A mock site that answers every document of this package from the demo tree. */
export function demoSite(extra: Record<string, MockHandler> = {}): MockSite {
  return mockSite({ operations: { ...handlers, ...extra } });
}
