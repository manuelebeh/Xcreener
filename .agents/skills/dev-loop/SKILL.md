---
name: dev-loop
description: Explore, plan, implement and verify loop for Xcreener code changes. Use for a feature, bug fix or refactor that touches more than one file, or any change to billing, auth, redaction, sharing or migrations. Skip it for a one-line fix or a question.
---

# Development loop

Slicing, severity labels and the "noticed, not touched" list are adapted from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT).

## 1. Explore (no edits)

- Read `.claude/rules/` for each app involved and the ADR of the area, if there is one.
- Trace the code path with CodeGraph. Name the files that will change and who depends on them.
- For a bug, reproduce it first. No reproduction, no fix: say what you tried.

## 2. Plan

Write these in the chat, short:

- **Acceptance criteria**: conditions someone can check, three at most per slice.
- **Slices**: each one works end to end and leaves `./test.sh` green. Riskiest first. Split a slice that touches more than five files or two unrelated areas.
- **Proof**: the test or command that will show each criterion.
- **Out of scope**: what you will leave alone.

Wait for the user's approval when the change touches billing, auth, data deletion, a migration, a public API or a new dependency, or when two readings of the request lead to different work. Otherwise continue.

## 3. Implement, one slice at a time

1. Write the test and run it alone: it must fail for the expected reason.
2. Write the least code that makes it pass.
3. Run that test again, then `./test.sh`, before the next slice.

Never change an existing test to make it pass. If a test looks wrong, stop and say why.

List problems you find outside the scope under "Noticed, not touched". Do not fix them.

## 4. Verify

1. Run `./test.sh` and keep its output. When the change touches the API routes, billing or account deletion, say that the skipped Postgres tests still have to pass in CI.
2. Check each criterion against its proof. Tests passing is not proof of a visual or native change: run the app, or say it was not checked.
3. For a change over about 50 lines, or in an area listed in step 2, get a review:

   ```sh
   git add -N . && git diff main > .git/review.diff
   ./test.sh > .git/review-checks.txt 2>&1; echo "exit $?" >> .git/review-checks.txt
   ```

   Then start the `reviewer` agent with the user's request, the acceptance criteria and those two paths. Fix Critical and Required findings, and review again if the fix is not trivial. If you disagree with a finding, tell the user instead of dropping it.

## 5. Report

- What changed, in one or two sentences.
- Each criterion with its proof: command and result.
- What was not verified.
- Noticed, not touched.

If the user had to correct the same thing twice, suggest a line for `docs/journal-steering.md`.
