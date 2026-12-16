# Worked example: intent-to-council

An invented subject: a synthetic open-source project, "Tidepool", decides how to ship a breaking change to its configuration format. The packet below holds only what the decision needs. The member answers are invented and summarised.

````markdown
## Council: How should Tidepool ship the new configuration format?

**Question:** Which of A (hard switch in 3.0), B (3.0 reads both formats, old one deprecated), C (do nothing) best serves "existing users upgrade without a broken build", ranked: 1. no broken builds 2. maintainer time 3. a clean format by 2027?  **Packet:** packet.md, 2.1 KB, sha256 prefix 9f3a1c
**Members:** codex: ok; claude: ok; agy: timed out after 300 s  **Settings:** default model, medium effort where the CLI has the setting; read-only

| Member | Position | Strongest reason | Biggest risk named | Confidence |
|--------|----------|------------------|--------------------|------------|
| codex | B | The packet says 38% of sampled projects pin an old config | Two parsers to maintain until 4.0 | medium |
| claude | B | A hard switch fails criterion 1 outright | Deprecation warnings that users ignore | high |

### Where they agree
- A fails the first criterion: the packet's sample of 40 public projects shows 15 with the old format.

### Where they disagree
- How long to keep the old parser: codex says until 4.0; claude says 12 months. Checked against the packet: it states a 12-month release cadence per major version, so the two are the same; resolved.

### Recommendation
B with confidence medium. It is the only option that meets criterion 1 and it costs one extra parser for one major version, which the maintainers accepted in the packet.
**What would change this:** a measured parser cost above one maintainer-week per release.
**Dissent kept:** none substantive; the third member timed out and is not counted.

### Done / needs your approval / blocked
- Done: decision record written in the working directory.
- Needs approval: posting the deprecation notice in the project's public channel.
- Blocked: nothing.
````

The note on why it passes the quality checks: the user confirmed the named members for this packet before anything was sent, the packet holds no private data, the one disagreement was checked against the packet, the failed member is reported rather than filled in, and the recommendation states its confidence and what would change it.
