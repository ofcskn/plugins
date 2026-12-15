# Diagram types and templates

One minimal, valid template per type. Replace the content, keep the structure. All subjects are invented. Types ending in `-beta` are newer and may change or be missing in older renderers (GitHub's renderer may lag the Mermaid release); say which renderer you assumed.

Style rules for every type: ids are short lowercase words with underscores, labels are short, one question per diagram, and about 15 nodes at most.

## Flowchart: steps, decisions, loops

Use for a process or algorithm. Directions: `TB`/`TD` (top down), `BT`, `LR`, `RL`. Shapes: `[ ]` process, `( )` rounded, `([ ])` start or end, `{ }` decision, `[( )]` store, `[[ ]]` subroutine. Quote labels that hold punctuation.

```mermaid
flowchart LR
  accTitle: Signup flow
  accDescr: A visitor signs up, confirms by e-mail and reaches the dashboard.
  visit(["Visitor opens page"]) --> form["Fill in form"]
  form --> valid{"Valid input?"}
  valid -->|"no"| form
  valid -->|"yes"| mail["Send confirmation mail"]
  mail --> confirm{"Link clicked within 24 h?"}
  confirm -->|"yes"| dash(["Dashboard"])
  confirm -->|"no"| expired(["Account expires"])
```

Group related nodes with `subgraph`:

```mermaid
flowchart TB
  subgraph intake["Intake"]
    receive["Receive request"] --> triage{"Urgent?"}
  end
  subgraph handling["Handling"]
    fast["Handle today"]
    slow["Queue for review"]
  end
  triage -->|"yes"| fast
  triage -->|"no"| slow
```

## Sequence diagram: who talks to whom, in order

Use for interactions over time, including failures. `->>` is a request, `-->>` a reply. Blocks: `alt/else`, `opt`, `loop`, `par`, `critical`, `break`; each closes with `end`.

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant W as Web app
  participant P as Payment provider
  U->>W: Submit order
  W->>P: Create charge
  alt charge accepted
    P-->>W: Confirmation
    W-->>U: Receipt
  else charge declined
    P-->>W: Decline reason
    W-->>U: Ask for another method
  end
  Note over W,P: Retry at most once
```

## Class diagram: kinds of things and their relations

Use for structure and ownership. Relations: `<|--` inheritance, `*--` composition, `o--` aggregation, `-->` association, `..>` dependency. Cardinality goes in quotes.

```mermaid
classDiagram
  class Order {
    +String id
    +Date placedAt
    +total() Money
  }
  class Customer {
    +String name
  }
  class LineItem {
    +int quantity
  }
  class Payable {
    <<interface>>
    +pay() void
  }
  Customer "1" --> "0..*" Order : places
  Order "1" *-- "1..*" LineItem : contains
  Order ..|> Payable
```

## State diagram: lifecycle and legal transitions

Use for one thing that changes state. Every state needs a way in, and every non-final state a way out.

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> InReview : submit
  InReview --> Approved : approve
  InReview --> Draft : request changes
  Approved --> Published : publish
  Published --> [*]
```

## Entity-relationship diagram: data and keys

Use for stored data. Cardinality: `||` exactly one, `o|` zero or one, `}o` zero or many, `}|` one or many.

```mermaid
erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ LINE_ITEM : contains
  CUSTOMER {
    string id PK
    string name
  }
  ORDER {
    string id PK
    string customer_id FK
    date placed_at
  }
```

## User journey: how an experience feels

Scores run from 1 (bad) to 5 (good). Name the actors after the score.

```mermaid
journey
  title Checkout as experienced by a first-time buyer
  section Discover
    Find product: 4: Buyer
    Read reviews: 3: Buyer
  section Pay
    Enter address: 2: Buyer
    Confirm payment: 3: Buyer, Payment provider
```

## Gantt: schedule and dependencies

Use `after <id>` for dependencies and `milestone` for zero-length events.

```mermaid
gantt
  title Launch plan
  dateFormat YYYY-MM-DD
  section Build
    Draft spec :a1, 2026-01-05, 5d
    Implement :a2, after a1, 10d
  section Release
    Review :a3, after a2, 3d
    Launch :milestone, a4, after a3, 0d
```

## Mind map: a topic in parts

Indentation defines the tree. Use it for exploring an idea, then pick one branch for a sharper diagram.

```mermaid
mindmap
  root((Launch idea))
    Audience
      Existing users
      New segments
    Risks
      Timing
      Support load
    Proof
      Pilot results
```

## Timeline: events in order

Each line is a period followed by one or more events.

```mermaid
timeline
  title History of a feature
  2026-Q1 : Idea written : Brief approved
  2026-Q2 : Prototype : First pilot
```

## Git graph: branching and merging

```mermaid
gitGraph
  commit id: "init"
  branch feature
  checkout feature
  commit id: "add skill"
  checkout main
  merge feature
  commit id: "release" tag: "v1.1.0"
```

## Pie chart: parts of a whole

Values need a source and a window; state both outside the chart.

```mermaid
pie showData
  title Where support requests come from
  "Billing" : 40
  "Login" : 35
  "Other" : 25
```

## Quadrant chart: comparing options on two axes

Positions run from 0 to 1 on each axis. They are judgements: say who made them.

```mermaid
quadrantChart
  title Priority of ideas
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan carefully
  quadrant-2 Do first
  quadrant-3 Skip
  quadrant-4 Fill in
  Idea A: [0.2, 0.8]
  Idea B: [0.7, 0.6]
```

## Requirement diagram: requirements and how they are verified

```mermaid
requirementDiagram
  requirement login_req {
    id: 1
    text: "A user can sign in with a single-use link."
    risk: medium
    verifymethod: test
  }
  element login_test {
    type: "unit test"
  }
  login_test - verifies -> login_req
```

## C4 context: a system and its neighbours

```mermaid
C4Context
  title System context for the order service
  Person(buyer, "Buyer", "Places orders")
  System(orders, "Order service", "Takes and tracks orders")
  System_Ext(pay, "Payment provider", "Charges cards")
  Rel(buyer, orders, "Places orders")
  Rel(orders, pay, "Charges")
```

## Architecture diagram (beta): services and groups

```mermaid
architecture-beta
  group api(cloud)[API]
  service db(database)[Database] in api
  service server(server)[Server] in api
  db:L -- R:server
```

## Block diagram (beta): a layout of blocks

```mermaid
block-beta
  columns 3
  a["Client"] b["Gateway"] c["Service"]
  a --> b
  b --> c
```

## Sankey (beta): where a quantity flows

Each row is `source,target,value`. Inflow to a node should equal its outflow unless you show a loss.

```mermaid
sankey-beta
Visits,Signups,300
Visits,Bounced,700
Signups,Paid,60
Signups,Free,240
```

## XY chart (beta): a numeric series

```mermaid
xychart-beta
  title "Signups per week"
  x-axis [w1, w2, w3, w4]
  y-axis "Signups" 0 --> 100
  bar [20, 35, 50, 80]
  line [20, 35, 50, 80]
```

## Kanban (beta): work by stage

```mermaid
kanban
  todo[To do]
    t1[Write the brief]
  doing[Doing]
    t2[Draft the diagram]
  done[Done]
```

## Walkthrough table

Use this for every diagram. A finding is any dead end, missing edge, unreachable element or assumption the source did not state.

```markdown
| Path | Nodes visited | Outcome | Finding |
|------|---------------|---------|---------|
| Happy path | visit, form, valid, mail, confirm, dash | Dashboard reached | - |
| Failure: mail never arrives | mail, confirm | Account expires | No resend edge; add one or accept |
| Edge: form submitted twice | form, valid | Two mails sent | Not modelled; open question |
```
