# 07: Selections and variables

**Shows:** `checkSelection()` and what every builder does with your selection; why values are always variables.

```bash
npm run build && npm run examples -- 07
```

The builders write every **value** (an alias, a search text, an id) as a GraphQL variable. The **selection** is code
you write, not input: `checkSelection` makes sure it cannot break out of its braces.

| Refused | Why |
|---|---|
| empty | a selection names at least one field |
| unbalanced braces | could close the query and open another operation |
| `#` comments | the document is one line: a comment would swallow the rest |
| `"""` block strings, unclosed strings | could hide braces |
| starts with `query`, `mutation`, `subscription`, `fragment` | a selection is fields, not an operation |

**Never build a selection from visitor input.** Choose between selections you wrote instead.
