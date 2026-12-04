# Selections (deep dive)

**What this is.** What a selection is, what it may contain, what `checkSelection` refuses and why, and patterns for
reusing selections. **When to use it.** Writing selections for content classes, or reviewing code that builds them.

Quick example:

```ts
import { checkSelection, nodeQuery } from '@exponentialcms/query';

const TEASER = 'name url ... on ng_article { title image { alt variations(aliases: ["small"]) { url width height } } }';
checkSelection(TEASER); // fine
const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ first: 10 }, TEASER);
```

## What a selection is

The text between the braces of a field: the fields you want back. Everything GraphQL allows there is allowed:

| Allowed | Example |
|---|---|
| fields of `Content` | `id name url urlAlias published modified language languages` |
| nested fields | `mainLocation { id parentId depth }` |
| fields with arguments, string literals included | `excerpt(length: 200)`, `variations(aliases: ["small", "large"])` |
| inline fragments on class types | `... on ng_article { title }` |
| aliases | `teaser: intro { text }` |
| fragment spreads | `...Teaser` (but the fragment definition is not part of the document: see below) |

## What is refused, and why

A selection is pasted into the document. A selection that could close the braces early could add another operation
to the document. `checkSelection` refuses everything that could do that:

| Refused | Reason |
|---|---|
| empty or blank | GraphQL needs at least one field |
| unbalanced braces (counted outside string literals) | could close the field and open something else |
| `#` outside a string | the document is one line: a comment would swallow the rest, braces included |
| `"""` anywhere | block strings could hide braces |
| a `"` without its pair | could hide braces |
| text starting with `query`, `mutation`, `subscription`, `fragment` | a selection is fields, not an operation |

`checkSelection` does **not** validate the fields against the schema. A misspelled field passes and the server answers
`VALIDATION`. Use generated types and a contract test to catch those.

## Rules for your code

1. **Selections are constants of your code.** Never build one from a visitor's input, a URL parameter, or a CMS
   field. Choose among selections you wrote:

```ts
const SELECTIONS = { teaser: 'name url', full: 'name url ... on ng_article { title body { html } }' } as const;
type View = keyof typeof SELECTIONS;
function selectionFor(view: string | null): string {
  return view && view in SELECTIONS ? SELECTIONS[view as View] : SELECTIONS.teaser;
}
```

2. **Values go in arguments, not selections.** An image alias inside a selection (`variations(aliases: ["small"])`)
   is fine as a constant of your code. A value from outside needs a variable, which the builders do not offer for
   selections: write that query by hand with a variable.

## Fragments

The builders write one operation; there is no place for fragment definitions. Keep reusable selections as string
constants and compose them:

```ts
import { nodeQuery } from '@exponentialcms/query';

const IMAGE = 'image { alt variations(aliases: ["small", "medium"]) { alias url width height } }';
const ARTICLE_TEASER = `name url ... on ng_article { title ${IMAGE} }`;
const RECIPE_TEASER = `name url ... on ng_recipe { cooking_time ${IMAGE} }`;
const mixed = nodeQuery({ urlAlias: '' }, 'name').children({ first: 12 }, `${ARTICLE_TEASER} ${RECIPE_TEASER}`);
```

## Naming styles

The type and field names depend on the site's naming style (`identifier`: `ng_article`, `short_title`; `pascal`:
`NgArticle`, `shortTitle`). A field named like a field of `Content` gets the suffix `_field` (`name_field`). Look at
the schema, or the codegen output, before writing selections. See
[exponential-background.md](exponential-background.md#naming-styles).

## The walk's selection

`walkChildren` adds `id remoteId modified location { id }` in front of your selection. Do not select them again with
other arguments; selecting them again plainly is harmless.
