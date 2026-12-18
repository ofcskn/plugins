# Worked example: intent-to-mermaid

An invented subject: the Fern Row seed swap. A volunteer coordinator wants to know whether the sign-up process for a seed swap table handles a full table and a repeat sign-up, before posting the process on the community board.

````markdown
## Diagram: Seed swap table sign-up

**Question it answers:** After seeing this, the reader can tell whether every sign-up request ends in a confirmed place, a waitlist place or a clear refusal.  **Reader / decision:** the coordinator; whether to post the process as written.
**Scope:** in: one sign-up request from form to reply; out: the swap day itself.  **Renderer assumed:** GitHub (Mermaid 10+)

```mermaid
flowchart TD
  accTitle: Seed swap sign-up
  accDescr: A sign-up request is checked for a duplicate and for a free table, then confirmed, waitlisted or refused.
  start(["Sign-up form received"]) --> dup{"Name already on the list?"}
  dup -->|"yes"| refuse_dup(["Reply: already signed up, no change"])
  dup -->|"no"| free{"Free table left?"}
  free -->|"yes"| confirm["Add name to the table list"]
  confirm --> reply_ok(["Reply: place confirmed"])
  free -->|"no"| wait["Add name to the waitlist"]
  wait --> reply_wait(["Reply: waitlisted, told when a place opens"])
```

### Walkthrough
| Path | Nodes visited | Outcome | Finding |
|------|---------------|---------|---------|
| Happy path | start, dup (no), free (yes), confirm, reply_ok | Place confirmed | - |
| Failure: table list is full | start, dup (no), free (no), wait, reply_wait | Waitlisted | Handled; no step moves a waitlisted name up when a place is cancelled |
| Edge: same person signs up twice | start, dup (yes), refuse_dup | Reply, no change | Handled for the table list; a name already on the waitlist is not checked separately |

### Assumptions and open questions
- Assumes one table per person; the source did not say whether a person may hold two.
- Cancellation is out of scope here. Open question: should a second diagram cover cancel and promote-from-waitlist?

**Lint:** clean
````
