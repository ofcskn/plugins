---
name: intent-to-content
description: Create content (social posts, emails, landing copy, announcements, scripts, articles, ads) from an intent rather than a topic, starting from the reader, the single action or belief change wanted, the channel's constraints, tone and proof, then drafting variants and checking them against the goal. Use when asked to write marketing, editorial or communication content, or when a content request names only a topic ("a post about X").
license: MIT
metadata:
  author: ofcskn
  group: intent
  version: "1.0.0"
---

# Intent to content

> **Intent principle.** Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

"Write a post about sustainable fitness habits" names a topic. An intent names a reader, a change in that reader and a way to judge whether the change happened. This skill writes from the intent, so that the content does a job instead of covering a subject.

## Start from the intent

If no intent brief exists, write one first (see `intent-to-brief`). Content needs these fields in particular:

- **Reader:** who they are, what they already believe, what they care about at the moment they read.
- **Job:** the one action or belief change wanted (click, reply, sign up, understand, trust).
- **Channel:** platform, format, length limit and where the reader encounters it.
- **Tone and voice:** the brand voice and the register this reader expects.
- **Proof:** what makes the message credible (data, example, testimonial, demonstration), and whether that proof is real and permitted.
- **Must not:** claims that are not allowed (medical, financial, legal, competitor), sensitive topics, overpromising.

## Procedure

1. **Write the message in one sentence.** It states what the reader should think or do and why they should. If it takes two sentences, the content has two jobs; split it or choose one.
2. **Find the reader's entry point.** Identify the problem, desire or moment that makes this reader stop. Open with that, not with the brand.
3. **Choose the proof.** Use only true, verifiable, permitted proof. Never invent statistics, quotes, testimonials or results.
4. **Draft within the channel's constraints**, such as character limits, link behaviour, how the opening line appears in the feed, and subject-line length.
5. **Make one call to action.** It is specific, low-friction and matched to the job.
6. **Write 2 or 3 variants that differ in one variable** (the hook, the angle or the call to action), so that a test can show which one works.
7. **Check each draft against the intent.** Confirm that it does the job for this reader, stays within the must-nots, and fits the length and tone.
8. **Say how success will be measured** (see `intent-to-metrics`), for example click-through to the article and not likes.

## Output

```markdown
## Content: <job> for <reader> on <channel>

**Message:** <one sentence>
**Proof used:** <source; verified? permitted?>

### Variant A: <variable tested>
<draft>

### Variant B: <variable tested>
<draft>

**CTA:** ... · **Length:** <n chars> · **Measure:** <metric>
**Checked against:** must-nots ✓ · tone ✓ · limit ✓
```

## Quality checks

- Would the intended reader stop at the first line?
- Is there exactly one job and one call to action?
- Is every claim true and permitted, with no invented proof?
- Do the variants differ in a single variable, so they can be tested?

## Anti-patterns

- Covering a topic without a job.
- Writing for the brand instead of the reader.
- Fabricated statistics or testimonials.
- Hashtag stuffing, three calls to action, or a generic "Learn more".
