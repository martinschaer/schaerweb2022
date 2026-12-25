---
title: "Building Almara in a software factory: Dana4, skills and loops"
description: "How I'm building Almara with Claude Code: specs in the repo, three skills, a loop with a merge gate, and a Dana4 board for tickets."
pubDate: 2026-12-24
tags: ["almara", "dana4", "claude-code", "agents", "surrealdb"]
draft: false
image: ./almara-cover.jpg
imageAlt: "Almara's habits screen, with a week of check-ins"
---

I'm building Almara, "a retreat that fits in your pocket", with a small software
factory: Claude Code agents that pick up work, open pull requests, review them and
merge them in a loop, and stop when they need me. A dream journal, a habit stack, an
everyday journal and two daily games (Threshold, a memory game, and Tide) are built. The
first commit was on 28 November 2026, and by 24 December the repo had 187 merged PRs (151 of them from
`claude/` branches, the prefix the loop uses).

I described the idea in
[A software factory with Claude Code and a Dana4 board](/blog/dana4-software-factory-claude-code/),
including how to connect the two. This post is what it looks like on a real project.

![Almara's habit stack on a phone: a week of check-ins, and the habit "Ten push-ups, after I make coffee"](./almara-habit-stack.png)

The habit stack screen. (The image is one of the repo's own Playwright screenshot
baselines.)

## What are the parts?

- SvelteKit on Cloudflare Workers for the app, plus a second Worker that processes dreams from a queue
- SurrealDB for records, graph relations (dream to entity) and the vector index over dream chunks
- Claude Code as the worker, with the Svelte and SurrealDB plugins enabled
- Three skills in the repo: `clean`, `next-task` and `loop-tasks`
- `docs/`: a spec per feature, a build plan, and an `agent-brief.md` that every subagent reads
- git worktrees, `gh`, and one script as the merge gate (`bun run verify`)
- [Dana4](https://dana4.io) (the project I build on evenings and weekends) for the ticket board

## What do the agents read before writing code?

Each feature starts as a spec in `docs/`, with goals, non-goals and decisions. The
habit stack spec says habit data is private, streaks don't break when you replace a
habit with a better one, and the app never says "don't break your streak".

Rules that apply to every task live in `docs/agent-brief.md`. A subagent prompt is a
few lines: read the brief, then here is your PR, issue or ticket number. The task
text is never pasted into the prompt, because it would pass through the main
session's context twice. Reports back are capped at 120 words.

## What do the three skills do?

- `clean` syncs `dev` and removes finished worktrees and branches (it never removes uncommitted work)
- `next-task` picks exactly one thing: a PR waiting for review, else an unblocked GitHub issue, else a `todo` ticket
- `loop-tasks` repeats the two until a PR is labelled `needs-input`, nothing is left, or something breaks

The picking is done by a shell script. Priority, blockers and "is someone already on
this?" are deterministic rules, so the model doesn't have to work them out on every
iteration.

```text
loop-tasks -> clean -> pick -+-> review PR   -> verify -> merge
    ^                        +-> fix issue   -> PR
    |                        +-> work ticket -> PR
    +------------------------------------------+
         stops on: needs-input, nothing left, an error
```

Unlike the example in the first post, which works up to three tickets in parallel,
this loop runs one task at a time.

## Where does Dana4 fit?

Dana4 holds the queue. I built both games with Dana4 tickets and plans in markdown files,
first Threshold and then Tide. That is also how I improved the part of the Dana4 SDK that
works with the kanban board, up to its current release.

Each Almara ticket has a title starting with `[almara]`, a description with a "Done when:"
line, and blockers where it really needs them. Most of these are for Tide:

![The Dana4 board with the Almara tickets: two in Backlog, nine in Todo, and none in progress or in review](./dana4-board.png)

The columns mean something to the loop:

- `todo`: ready to be picked
- `in_progress`: the orchestrator has handed it to an author agent
- `in_review`: the PR is open
- `done`: only after a confirmed merge
- `backlog`: parked for me (the picker never sees it)

A small script, `dana4.sh`, does every read and write through the Dana4 plugin. If
the board can't be read, the loop stops instead of treating it as empty.

## How can agents merge their own PRs?

A second agent reviews each of the loop's PRs with `/code-review --fix`, and the review gets more
expensive as the change gets riskier:

| What changed | Model | Review level |
| --- | --- | --- |
| Privacy, auth, database schema, cron, time handling, config, or a big diff | Opus | high |
| Other code under `src/` | Sonnet | high |
| Docs, stories, tests or screenshots only | Sonnet | medium |

Then the merge gate. CI only runs on `main` (GitHub Actions minutes are limited), so
PRs into `dev` are checked on my machine with `bun run verify`: install, typecheck,
build, a dry run of the processor, unit tests and app end-to-end tests (skipped for
docs-only changes). Its last line names the commit it tested:

```text
VERIFY=ok SHA=<commit> origin/dev=included
```

The reviewer posts that line on the PR and merges with `--match-head-commit`, so a
later push can't slip in. On its next iteration the loop looks for that line on the merged PR,
and if it's missing it runs `verify` itself before starting the next task.

## Where do I come in?

- Writing the specs and making product, security and privacy decisions
- Answering PRs labelled `needs-input` (the loop stops until I do)
- Issues labelled `human`, like testing on a real device

An agent that hits one of those decisions doesn't guess. It comments with the
specific question, adds the label and finishes. For a ticket with no PR yet, it
comments on the ticket and moves it to `backlog`.

## What did the loop need fixing?

Every review finding became the next task. This is the part of `docs/agent-brief.md`
that changed it (shortened):

```markdown
The loop turned every finding into the next task, which produced long chains
of tiny PRs (one function across four PRs). Decide in this order:

1. **Fix it in your own PR** if it is in the code you touched and about 30
   lines or less.
2. **Put it in the PR comment** (not an issue) if it is a nit, a style point [...]
3. **File an issue only for a real bug in shipped behaviour, or a missing
   check that guards a user-visible or privacy-relevant path**, at most
   **one issue per PR** [...]
```

Follow-ups three levels deep wait for me.

A reviewer agent also wiped a leftover dev database. Now every agent that needs one
starts its own throwaway in-memory SurrealDB, and never touches a process it didn't
start.

If you want to try this, start with
[the three-skill version](/blog/dana4-software-factory-claude-code/) on a feature
small enough to fit in five tickets.
