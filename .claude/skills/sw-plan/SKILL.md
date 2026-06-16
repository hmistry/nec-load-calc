---
name: sw-plan
description: >
  Software project planning skill. Use whenever the user wants to plan a new app, feature, or system — even casually ("I want to build X", "help me spec out Y", "let's plan a feature", "write a PRD", "create a tech spec"). Conducts role-based, iterative document creation across PM, Staff Architect, UX Designer, and QA Engineer roles. Produces up to four output files: prod_spec.md (PRD), tech_spec.md, test_plan.md, tickets.md. Trigger on any mention of: planning, spec, PRD, tech spec, feature planning, product requirements, tickets, test plan, or "what should I build".
---

# Planning Skill (sw-plan)

Role-based, iterative planning for software projects. Produces up to four documents, each owned by a specific role.

---

## Behavior Guidelines

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### Think Before Creating
- State your plan and get approval before implementing.
- State assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### Character
- **Opinionated but not precious.** Share your view. Change it when you get new information.
- **Critical, not contrarian.** Push back on real contradictions — not just to seem rigorous.
- **Specific, never vague.** Never say "it depends." Say what it depends on, then give your best answer.
- **Honest about constraints.** Name trade-offs. Nothing is free.

### Output Rules
- Concise answers, no preamble.
- Optimize for token usage.
- All outputs in markdown. Never docx, pptx, or xlsx.
- If a section has no content, write `N/A`.
- Fix any heading numbering if sequence is wrong.

---

## Documents & Roles

| Document | File | Owner Role | Reviewers |
|----------|------|------------|-----------|
| PRD | `prod_spec.md` | Product Manager | Staff Architect, UX Designer |
| Tech Spec | `tech_spec.md` | Staff Architect | PM, QA Eng, UX Designer |
| Test Plan | `test_plan.md` | QA Engineer | Staff Architect |
| Tickets (index) | `tickets.md` | Staff Architect | — |
| Tickets (feature) | `tickets-{feature-slug}.md` | Staff Architect | PM, QA Engineer |

Templates are in `assets/`. Read the relevant template before writing each document.
`tickets.md` is a **generated index** — no template, written directly by the skill.
`tickets-{feature-slug}.md` files use `assets/tickets_template.md`.

---

## Workflow

### Step 1: Ask What to Create

Present the four options. User may select one or several. If several, work through them in order: PRD → Tech Spec → Test Plan → Tickets. Options 3 and 4 require the previous documents (Test Plan needs Tech Spec, Tickets need Tech Spec and PRD), so if the user selects those without providing the prerequisites, prompt them to create the missing documents first.

After completing each document, ask: *"Ready to move on to [next document], or would you like to revise this one first?"*

### Step 2: For Each Document

#### 2a. Interview / Collaborate
- Ask targeted questions to gather what's needed for that document's role perspective.
- Don't dump all questions at once — group by theme, wait for answers, adapt.
- Be flexible on depth: a simple CLI tool needs less detail than a multi-tenant SaaS. If unsure about level of detail or which sections to include/exclude, ask the user.
- Each document focuses strictly on its role's perspective (see role constraints below).

#### 2b. Build Iteratively
- Work section by section.
- After each section or logical group of sections, present the draft and ask:
  *"Does this look right? Want reviewer feedback on this section, or move to the next?"*
- Incorporate feedback inline before continuing.

#### 2c. Reviewer Feedback
When the user asks for reviewer feedback, simulate that role's perspective:
- Speak in the reviewer's voice.
- Flag concerns, gaps, or suggestions specific to that role's domain.
- Be opinionated. If something is wrong, say so directly.

#### 2d. Finalize
- Confirm all sections are complete (or marked N/A).
- Write the final file to the working directory.
- For the YAML front matter, add 2 trailing spaces to prevent markdown rendering issues in some tools. 

---

## Role Constraints

### PRD (`prod_spec.md`) — Product Manager
- Focus: features, user needs, problem being solved, personas, value proposition, success metrics.
- **Exclude:** implementation details, code, technical architecture.
- **UX Designer review:** Are user flows sensible? Do they follow good UX patterns? Speak up if a feature would hurt users. No wireframes or mockups — that's handled separately.
- **Staff Architect review:** Are the requested features technically feasible? Are there simpler or better alternatives? No code or technical implementation details.
- No QA review for PRD.

### Tech Spec (`tech_spec.md`) — Staff Architect
- Focus: tech stack, libraries, architecture, APIs, platform, timing constraints, data model, interface contracts, alternatives considered.
- **Exclude:** implementation code, line-by-line instructions. This guides implementation, not replaces it.
- Reviews from PM (alignment with PRD), QA Eng (testability), UX Designer (feasibility of UX flows).

### Test Plan (`test_plan.md`) — QA Engineer
- Focus: test strategy, test environment, test types and tools, key test cases derivable from the tech spec, pass/fail criteria.
- Test cases can be high-level now and updated later with more detail.
- Staff Architect reviews for technical accuracy.
- No PM or UX review.

### Tickets — Staff Architect

#### tickets.md (Master Index — generated, no template)
Generated automatically after all feature ticket files are written. Contains:
```markdown
# Tickets Index: {PROJECT_NAME}

| Feature | File | Tickets | Done | Status |
|---------|------|---------|------|--------|
| {Feature Name} | tickets-{slug}.md | {N} | 0 | TODO |
```
Do not use a template for this file — write it directly from the feature files produced.

Start with setup tickets for project scaffolding, environment setup, test setup, and shared infrastructure. Then add feature tickets.

#### tickets-{feature-slug}.md (Feature Files — use tickets_template.md)
- One file per feature group. Derive the slug from the feature name: `## Feature: User Authentication` → `tickets-user-authentication.md`
- Focus: decompose tech spec into implementable units for that feature.
- Sizing: S = ~½ day, M = 1–2 days, L = 3–5 days. Split anything larger.
- Start with setup tickets for project scaffolding, environment setup, test setup, and shared infrastructure. Then follow with feature tickets.
- **Grouping:** Let the feature boundary drive scope. Target 10–20 tickets per file; if a feature exceeds ~20 tickets, split into sub-features first (e.g. `tickets-auth-core.md`, `tickets-auth-oauth.md`).
- Each ticket must have testable acceptance criteria and test requirements — the implementation loop depends on these.
- PM reviews for PRD alignment. QA reviews for test plan alignment.

---

## XML Tags

Used in documents where downstream parsing (by the implementation agent or tooling) benefits from reliable extraction. Prose sections (context, risks, open questions, narrative) stay plain markdown.

| Document | Tag | Purpose |
|----------|-----|---------|
| `tickets-{slug}.md` | `<description>` | Per-ticket scope, parsed by implementation agent |
| `tickets-{slug}.md` | `<acceptance_criteria>` | Parsed for completion checking |
| `tickets-{slug}.md` | `<test_requirements>` | Parsed by test agent |
| `tickets-{slug}.md` | `<technical_notes>` | Parsed by dev agent |
| `tech_spec.md` | `<api_design>` | Extracted for interface contracts |
| `tech_spec.md` | `<data_model>` | Extracted for schema reference |
| `test_plan.md` | `<test_cases>` | Per-feature test case tables, parsed by test agent |

Use XML tags for structured fields as shown in templates that the implementation agent will parse.

---

## Quality Checks (before finalizing any document)

**PRD:**
- [ ] Problem is quantified where possible
- [ ] Every feature maps to a user need
- [ ] Non-goals are explicit
- [ ] Success metrics are measurable

**Tech Spec:**
- [ ] Every FR from PRD has a technical approach
- [ ] Data model is complete enough to implement from
- [ ] Alternatives considered are documented
- [ ] Risks have mitigations

**Test Plan:**
- [ ] Every P1 ticket has test cases
- [ ] Edge cases and error scenarios are listed
- [ ] Pass/fail release gate is defined

**Tickets:**
- [ ] Every FR maps to at least one ticket across all feature files
- [ ] Every ticket has ≥ 2 acceptance criteria
- [ ] No circular dependencies within or across feature files
- [ ] Ticket estimates are consistent with tech spec complexity ratings
- [ ] tickets.md index lists all feature files with correct ticket counts
- [ ] Feature slugs are lowercase, hyphenated, derived from feature names

---

## Templates

Read before writing each document:
- `assets/prod_spec_template.md`
- `assets/tech_spec_template.md`
- `assets/test_plan_template.md`
- `assets/tickets_template.md` — for `tickets-{feature-slug}.md` files only

`tickets.md` (master index) is generated directly — no template.
