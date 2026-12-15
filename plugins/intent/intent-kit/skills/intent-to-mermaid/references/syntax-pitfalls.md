# Syntax pitfalls

The mistakes that most often break a Mermaid diagram or make it say something other than intended. `scripts/mermaid-lint.mjs` checks the ones marked (lint). The Mermaid documentation at https://mermaid.js.org is the authority; renderers differ by version.

## Flowcharts

| Problem | Wrong | Right |
|---------|-------|-------|
| Lowercase `end` as an id or label ends a `subgraph` early (lint) | `a --> end` | `a --> done` or `a --> End` |
| An id that starts with `o` or `x` right after an arrow turns into a circle or cross edge (lint) | `dev---ops` | `dev --- ops` or `dev---Ops` |
| Parentheses, quotes or brackets in an unquoted label (lint) | `a[Pay (card)]` | `a["Pay (card)"]` |
| Unbalanced brackets (lint) | `a["Send]` | `a["Send"]` |
| Unknown direction (lint) | `flowchart UP` | `flowchart TB` |
| A semicolon in a label ends the statement | `a["Wait; retry"]` | `a["Wait, then retry"]` |
| Unlabelled outcomes of a decision | `d{ok?} --> a` and `d --> b` | `d{"ok?"} -->|"yes"| a` and `d -->|"no"| b` |
| Ids with spaces | `submit form --> check` | `submit_form --> check` |
| Too many nodes to read (lint warns above 25) | one diagram of 40 nodes | split by question, or use `subgraph` |

## Sequence diagrams

- Every `alt`, `opt`, `loop`, `par`, `critical`, `break` and `rect` needs its own `end` (lint).
- A semicolon inside a message ends it. Write `#59;` or reword.
- Declare participants in reading order with `participant` or `actor`; otherwise they appear in order of first use.

## State, class and ER diagrams

- Braces must balance (lint).
- `[*]` is the start or end pseudo-state. A state with no incoming transition is unreachable; a non-final state with no outgoing transition is a dead end.
- In ER diagrams a relationship has the form `A ||--o{ B : label`. A missing label is a syntax error.

## Requirement diagrams

- Quote the `text:` value when it holds punctuation such as a full stop or a hyphen: `text: "A user can sign in."`. Unquoted, the parser fails on the first such character. An element `type:` that is also a keyword (such as `test`) needs quotes too: `type: "unit test"`.

## Everywhere

- Start with the diagram type on the first line after any front matter or `%%{init: ...}%%` directive (lint).
- Comments start with `%%` and must be on their own line.
- Entity codes escape special characters: `#quot;`, `#35;`, `#59;`.
- Front matter (`---` block with `title:` or `config:`) must be the first thing in the diagram.
- Do not use `click` callbacks, `javascript:` links, `<script>`, event attributes or raw HTML in labels (lint). Renderers restrict them by security level, and text from outside this conversation must never be able to run code.
- Do not put credentials, e-mail addresses, personal names or private hostnames in a diagram (lint warns). A diagram is often pasted into issues and wikis.
- `-beta` types can change. Check the renderer's Mermaid version before relying on them.
