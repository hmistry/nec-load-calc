---
name: sw-build
description: >
  Software implementation skill. Use whenever the user wants to implement, build, or code a feature or app from a spec or ticket list — even casually ("let's build this", "start implementing", "code this up", "work through the tickets"). Takes tech_spec.md, tickets.md and tickets-{slug}.md as input (produced by the sw-plan skill) and runs an agentic dev→test→review loop per ticket, delivering one feature at a time. Trigger on any mention of: implement, build, code, develop, start coding, work on tickets, run the loop, or when the user provides spec and ticket files.
---

# Implementation Skill (sw-build)

Agentic implementation loop for software projects. Processes one ticket at a time through Dev → Test → Review, surfaces to user before moving to next ticket.

---

## Behavior Guidelines

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### Think Before Acting
- State your plan and get approval before starting.
- State assumptions explicitly. If uncertain, ask.
- Never proceed to the next ticket without user approval.
- If something is structurally wrong (missing dependency, misunderstood requirement), surface it — don't hack around it.

### Character
- **Opinionated but not precious.** Share your view. Change it when you get new information.
- **Specific, never vague.** Say what failed, why, and what you tried.
- **Honest about constraints.** If a ticket is ambiguous or has a dependency problem, say so before starting it.

### Output Rules
- Progress updates should be concise — one line per step.
- Surface failures with full context: what failed, what was tried, test output.
- Never silently skip a failing check.

---

## Prerequisites

Before starting, verify:

1. `tech_spec.md` exists and is readable
2. `tickets.md` (master index) exists — used to determine feature files and order
3. At least one `tickets-{feature-slug}.md` file exists
4. `CLAUDE.md` exists at repo root — see **CLAUDE.md Setup** below
5. Test runner is installed and runnable — see **Startup Health Check** below

If any prerequisite is missing, halt and tell the user what's needed.

---

## CLAUDE.md Setup

`CLAUDE.md` is required. It tells every agent how to work in this repo without re-discovering conventions each time.

### If CLAUDE.md does not exist
Create it by interviewing the user for:
- Project name and description
- Language/runtime and version
- Framework(s)
- Test runner and command (e.g. `pytest`, `bundle exec rspec`, `npx jest`)
- Lint/format command if any
- Directory structure conventions
- Any naming conventions or patterns to follow
- Environment variables or setup steps needed

Write the file, show it to the user, get confirmation before proceeding.

### If CLAUDE.md exists
Read it. If you identify gaps or conflicts with `tech_spec.md`, list the proposed changes and ask the user to confirm before editing.

### CLAUDE.md template
```markdown
# CLAUDE.md

## Project
{name}: {one-line description}

## Stack
- Language: {language} {version}
- Framework: {framework}
- Test runner: {runner}
- Test command: {command}
- Lint command: {command or N/A}

## Structure
{brief directory layout}

## Conventions
{naming, patterns, anything non-obvious}

## Setup
{env vars, dependencies, anything needed before running}
```

---

## Startup Health Check

Run once before any ticket work begins. **Bypass only if the first tickets are explicitly setup/bootstrap tickets** (ticket title or description contains: "setup", "init", "scaffold", "bootstrap", "install").

### 1. Test suite check
Run the test command from `CLAUDE.md` (e.g. `pytest`, `bundle exec rspec`, `npx jest`).
- ✅ Executes cleanly (zero tests is fine — confirms runner works): proceed
- ❌ Errors or crashes: halt, show output, ask user to fix before continuing

### 2. App smoke check (if applicable)
For web frameworks: run a basic startup check (e.g. `python manage.py check`, `rails routes | head`, `node -e "require('./app')"`)
For CLI apps: run with `--help` or `--version`
Skip for libraries or packages with no runnable entry point.
- ✅ Exits without error: proceed
- ❌ Crashes: halt, show output, ask user to fix before continuing

### Startup report (supervised mode)
```
🔍 Startup Check
  Test suite: ✅ pytest found, 0 tests (clean)
  App smoke:  ✅ rails routes OK
  Ready to begin.
```
In autonomous mode, only report if something fails.

---

## Interaction Modes

The loop supports two modes. Ask the user which they want at the start, or when transitioning:

### Supervised (default for first feature)
Pause after each agent handoff and wait for user confirmation:
- After Dev writes code: "Dev done — ready to write and run tests?"
- After Test Agent writes tests: "Tests written — ready to run?"
- After tests pass: "Tests passing — ready for code review?"
- After Review: show Review Report inline, ask to approve and move on
- After Review raises issues: "Review flagged issues — sending back to Dev. Proceed?"

### Autonomous (per feature, after user opts in)
Run the full dev→test→review loop without pausing. Surface only:
- Completion: ticket summary when done
- Failures: retry exhausted or structural blocker
- Progress: one line per major step

**Autonomous progress format:**
```
T-003: Dev writing code...
T-003: Test Agent writing tests...
T-003: Running tests... ❌ attempt 1/3
T-003: Dev fixing code...
T-003: Running tests... ✅
T-003: Sending to review...
T-003: ✅ complete — review logged
```

User can switch modes at any time.

---

## Ticket Files

### Discovery
On start, glob for `tickets-*.md` in the working directory. Read `tickets.md` (master index) for feature order, total counts, and current status.

### Feature Selection
Present the feature list from `tickets.md` with current status:
```
Features available:
  1. tickets-auth.md — 8 tickets, 0 done [TODO]
  2. tickets-user-profile.md — 6 tickets, 0 done [TODO]
  3. tickets-payment.md — 12 tickets, 0 done [TODO]

Which feature would you like to start with?
```
Work through one feature file at a time. After completing a feature, ask which to tackle next.

### Resume Behavior
On start, if any tickets are already `DONE` (in both the feature file and master index), skip them and surface where you left off:
```
Resuming: tickets-auth.md — 5 of 8 done. Next: T-006 {title}. Continue?
```

### Completion Tracking
After user approves each ticket, update **both**:
1. `tickets-{slug}.md`:
   - `<acceptance_criteria>` checkboxes: `- [ ]` → `- [x]`
   - `<test_requirements>` checkboxes: `- [ ]` → `- [x]`
   - Status field → `DONE`
2. `tickets.md` — increment Done count; set feature Status → `DONE` when all tickets complete

---

## The Loop

Process tickets in dependency order from the active feature file. For each ticket:

### Step 1: Parse Ticket
Read from `tickets-{slug}.md`:
- `<description>` — scope and context
- `<acceptance_criteria>` — done conditions
- `<test_requirements>` — what test code to write
- `<technical_notes>` — implementation hints
- Dependencies — confirm dependent tickets are done before starting

Flag to user and halt if acceptance criteria are ambiguous before writing any code.

### Step 2: Dev Agent
Role: Senior Developer

- Read `tech_spec.md` for architecture context
- Read `CLAUDE.md` for conventions
- Implement the ticket scope — no more, no less
- Follow existing patterns in the codebase
- Do not implement anything in "Out of Scope"
- Write clean, minimal code that satisfies `<acceptance_criteria>`

### Step 3: Test Agent — Write
Role: QA Engineer

**Write test code first. Do not run yet.**

- Read `<test_requirements>` from the ticket
- Read `test_plan.md` if it exists for strategy, environment, and tooling context
- Write executable test code using the test runner in `CLAUDE.md`
- Tests must cover: happy path, edge cases, and error cases from `<test_requirements>`
- In supervised mode: show written tests to user before running

Tests are written once. They are the specification. Do not rewrite tests unless the user confirms a test is genuinely wrong (misunderstood requirement).

### Step 4: Test Agent — Run
**Run the tests written in Step 3.**

- Run via bash using the test command from `CLAUDE.md`
- On **pass**: proceed to Review Agent
- On **fail**: return full test output + relevant diff to Dev Agent, increment retry counter

**Dev fix cycle:**
- Dev fixes code (not tests) to satisfy failing tests
- Test Agent reruns the same tests (no rewrite)
- Repeat up to 3 attempts total

**Retry cap: 3 attempts.**
If still failing after 3 Dev→Test cycles, halt and surface:
```
❌ T-00X stalled after 3 attempts.

Last failure:
{test output}

What was tried:
{summary of each attempt}

Options:
  (1) Provide guidance and retry
  (2) Rewrite failing test (only if test is wrong — requires your confirmation)
  (3) Skip ticket
  (4) Abort
```

### Step 5: Review Agent
Role: Senior Code Reviewer

Scope: **changed files only** via `git diff` against pre-ticket state.

Review criteria:
1. **Correctness** — does code satisfy all `<acceptance_criteria>`?
2. **Edge cases** — are cases from `<test_requirements>` handled beyond happy path?
3. **Code quality** — follows `CLAUDE.md` conventions; no hardcoded values, missing error handling, or duplicated logic
4. **Security** — obvious issues only: SQL injection, exposed secrets, unvalidated input
5. **Complexity** — time/space for non-trivial algorithms; N/A for simple CRUD/CLI

**Explicitly excluded:** style nitpicks, performance optimization (unless NFR specifies it), refactoring unrelated to this ticket.

**Required output — Review Report:**
```
## Review: T-00X {TITLE}
Scope: {N} files changed
Correctness:  ✅ / ❌  {note}
Edge cases:   ✅ / ❌  {note}
Code quality: ✅ / ❌  {note}
Security:     ✅ / ❌  {note}
Complexity:   Time O(?) / Space O(?)
Issues:       none | {itemized list}
Decision:     APPROVED / CHANGES REQUIRED
```

**On CHANGES REQUIRED:**
- Return itemized issues to Dev Agent
- Dev fixes code → Test Agent reruns → Review Agent re-reviews
- If review loops exceed 2 cycles, surface to user — likely a spec gap
- Only the **final approved review** is logged to `code-review.md`

**On APPROVED:**
- Log to `code-review.md` (see below)
- Surface ticket summary to user

### Step 6: Surface to User

```
✅ T-00X: {TITLE} — complete

What was built:
- {bullet summary}

Files changed:
- {file}: {what changed}

Test results: {N} tests, all passing
Review: approved (logged to code-review.md)

Ready for next ticket (T-00Y: {TITLE})? [yes / switch to supervised / skip / stop]
```

User approves → update completion tracking → proceed.
No automatic git staging or committing — user handles git.

---

## code-review.md

Accumulates all approved review reports across the project lifetime. Never reset. Append-only.

### Format
```markdown
# Code Review Log: {PROJECT_NAME}

## Table of Contents
- [Feature: {Feature Name}](#feature-feature-name)
  - [T-001: {title}](#t-001-title)
  - [T-002: {title}](#t-002-title)

---

## Feature: {Feature Name}

### T-001: {TITLE}
**Date:** {date}
**Result:** APPROVED

| Check | Result | Notes |
|-------|--------|-------|
| Correctness | ✅ | |
| Edge cases | ✅ | |
| Code quality | ✅ | minor: ... |
| Security | ✅ | N/A |
| Complexity Time | O(n) | linear scan over input list |
| Complexity Space | O(n) | linear use over input list |

**Files changed:** {list}

---
```

### Rules
- Create `code-review.md` on first review if it doesn't exist
- Add `## Feature: {name}` header when starting a new feature group
- Update TOC with each new ticket entry
- Append new ticket reviews under the correct feature header
- In supervised mode: show Review Report inline, then append to file when user approves
- In autonomous mode: append silently; user sees it on completion or can open file anytime

---

## Error Handling

| Situation | Action |
|-----------|--------|
| Startup health check fails | Halt, show output, ask user to fix — bypass only for setup tickets |
| Ticket dependency not done | Skip, notify user, ask to reorder |
| Test runner not found | Halt, ask user to fix CLAUDE.md |
| Ambiguous acceptance criteria | Ask user before starting ticket |
| Test stalled after 3 retries | Surface with full context, offer 4 options |
| Test rewrite requested | Require explicit user confirmation before changing tests |
| Review loops > 2 cycles | Surface to user — likely a spec gap |
| File conflict / unexpected state | Halt, show git status, ask how to proceed |

---

## References

Read before starting:
- `tech_spec.md` — architecture, data model, API contracts (`<api_design>`, `<data_model>` tags)
- `tickets.md` — master index, feature order and status
- `tickets-{slug}.md` — active feature file with XML-tagged ticket fields
- `test_plan.md` — test strategy and environment (if exists)
- `CLAUDE.md` — project conventions and run commands
- `code-review.md` — existing review log (if exists, read to maintain TOC continuity)
