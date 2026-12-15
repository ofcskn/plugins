# Example intent brief

A filled-in brief for an invented request. The subject is synthetic: "Harbor Lane Library" is not a real organisation. Copy the structure, not the content.

```markdown
## Intent brief

- **Request (verbatim):** "Write something to get more people to the library's weekend coding club."
- **Outcome:** At least 12 children aged 9 to 13 are registered for the next four-week session before its first meeting. [inferred from "more people"; the target number is assumed]
- **Why:** The last session ran at 5 of 15 places, and the funding report due in January needs attendance above 10. [stated]
- **Audience:** Parents and guardians of children aged 9 to 13 in the library's neighbourhood. They read the monthly newsletter and the noticeboard, know the library exists, and do not know the club exists. They will decide whether to sign their child up. [assumed]
- **Definition of done:**
  1. One newsletter paragraph of at most 90 words, readable by a parent in under 30 seconds.
  2. It states the day, time, age range, cost (free) and how to register, each in its own sentence.
  3. It contains no claim about learning outcomes or future careers.
  4. A person who has not seen the club's description can answer "what is it, for whom, how do I join" from the paragraph alone.
- **Constraints:** Plain text; no images; newsletter deadline is Friday; tone matches the previous issues (warm, short sentences); registration is by the existing web form only.
- **Priorities (ranked):** 1. accuracy of dates and eligibility 2. registrations 3. brevity 4. style
- **Non-goals:** A social media campaign; a poster; changing the age range or schedule; collecting new personal data from parents.
- **Context available:** The club description page, the last two newsletters, the registration form link, the attendance figures above.
- **Assumptions:** The target of 12 is a goal, not a promise (reversible: change the number). The next session starts in three weeks (check the club page).
- **Open questions (material only):** Should the paragraph also go on the noticeboard? Default: no, newsletter only.
- **Next skill:** intent-to-content
```

## Why each field looks this way

- The request is quoted exactly; the interpretation lives in Outcome.
- Outcome is a state of the world with a number, not "write a paragraph".
- Every checkable item in Definition of done can be verified by someone other than the author.
- Priorities are ranked so that a conflict (a longer paragraph that is more persuasive) resolves to accuracy and brevity.
- Non-goals name work a capable agent might add unasked.
