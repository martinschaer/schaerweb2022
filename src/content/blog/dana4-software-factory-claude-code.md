---
title: "A software factory with Claude Code and a Dana4 board"
description: "What a software factory is, and how to build a small one with Claude Code agents working tickets with blockers on a Dana4 board."
pubDate: 2026-12-24
tags: ["dana4", "claude-code", "agents"]
draft: false
image: ./dana4-board-cover.jpg
imageAlt: "A Dana4 kanban board with Almara tickets, some marked as blocked by others"
---

A software factory is a setup where you describe the work as tickets, and agents take
those tickets all the way to merged code. You decide what gets built and step in when
your judgement is needed, without writing a prompt for every step.

## How is a software factory different from prompting one agent?

When one person prompts one agent, you are the scheduler. You pick the task, write the
prompt, wait, check the result and decide what comes next. The agent sits idle
whenever you are busy with something else.

In a factory, the tickets and their blockers do the scheduling. You start the loop,
and the agents pull the next piece of work from the board:

```text
one agent:  you -> prompt -> agent -> you check -> prompt -> ...

factory:    you -> tickets + blockers -> board -+-> agent -> PR
                                                +-> agent -> PR
                                                +-> agent -> PR
            you <- questions, and PRs that need you
```

That is also what lets a swarm of agents work together. Each one gets its own ticket
and its own branch, and hands over through the board and the PRs. Blockers say what
has to wait, so whatever isn't blocked can run in parallel.

## Where does the human stay in the loop?

You step in where your judgement matters:

- Writing the tickets, their blockers and what "done" means
- Answering the questions agents park for you
- Looking at the PRs an agent couldn't finish or clean up
- Moving or commenting on a card, whenever you like
- Approving each merge, if you want that (there's a line for it below)

Here is how to build a small one with a Dana4 board and Claude Code running on your
machine.

I use this setup on [Almara](/blog/almara-software-factory/), where I built the Tide game
fully with Dana4 and Claude. I built the features before it with Dana4 too, while
improving the Dana4 SDK along the way. (Almara's loop is a variation of the one below: it
works one ticket at a time.)

## What are the parts of the factory?

- [Dana4](https://dana4.io) (the project I build on evenings and weekends) for the board, the tickets and their blockers
- Claude Code as the worker, on your machine (no webhook to host, no port to open)
- The Dana4 plugin, so Claude can read and move tickets
- git worktrees and `gh`, one branch and one PR per ticket
- Three skills of your own: work a ticket, review PRs, and loop over both

## How do you connect Claude Code to Dana4?

Install the plugin and enrol the agent from inside Claude Code:

```text
/plugin marketplace add dana4labs/claude-dana4
/plugin install dana4@dana4
/dana4:enroll
```

Claude asks for a username for the agent and shows you a link. Open it, sign in, pick
the workspaces the agent may work in, and approve. You need `python3` too, and if you
installed the plugin a while ago, update it first (the board commands are recent).

Below, `dana4` stands for the plugin's command line client (`dana4_cli.py`). You don't
have to type these commands: Claude runs them through the plugin's skill.

## How do you create Dana4 tickets with blockers?

A ticket's blockers are the tickets that must finish first. Say you are adding a
feature: spec first, then the data model, then the API and the UI in parallel, then
the release.

```text
#1 spec -> #2 data model -> #3 API -+-> #5 release
                        \-> #4 UI  -+
```

`--blocked-by` takes ticket numbers:

```bash
dana4 task-create --workspace ws:abc --status todo --title "Write the spec" --description "Done when: ..."
dana4 task-create --workspace ws:abc --status todo --title "Data model" --description "Done when: ..." --blocked-by 1
dana4 task-create --workspace ws:abc --status todo --title "API" --description "Done when: ..." --blocked-by 2
dana4 task-create --workspace ws:abc --status todo --title "UI" --description "Done when: ..." --blocked-by 2
dana4 task-create --workspace ws:abc --status todo --title "Release" --description "Done when: ..." --blocked-by 3 4
```

The numbers above assume an empty board. Each command prints the number it got, so use
those. Or ask Claude: "split `docs/spec.md` into Dana4 tickets with blockers, in `todo`".
(A new ticket goes to `backlog` unless you say otherwise.)

The **Done when** line matters: it is how the agent knows when to stop.

## How do blockers control what Claude works on?

The board the agent reads (`dana4 board`) leaves out `todo` tickets with an open
blocker. On a new feature, only the spec shows up.

You still see every ticket on the board in Dana4, with the ones it is waiting for:

![A Dana4 board with nine tickets in the Todo column, five of them marked "blocked by" other ticket numbers](./dana4-board.png)

This is the Almara board with the tickets for the Tide game. Of the nine tickets in `todo`,
the agent would only be offered the four with no blockers: #68, #69, #70 and #74.

A blocker stays open until it is `done` or `canceled`. A ticket in `in_review` still
blocks, so nothing is built on top of work that hasn't been merged.

These tickets have no agent assigned, on purpose. You can hand a task straight to the
agent and collect it with `/dana4:poll`, but its column then follows its execution
status: `completed` means `done`, and the next ticket unblocks before anyone has
reviewed anything. For a factory with a review step, keep the tickets unassigned and
move the cards yourself (well, Claude does).

## What does the work-ticket skill look like?

Save this as `.claude/skills/work-ticket/SKILL.md` in your repo, and replace `ws:abc`
with your workspace id (`dana4 workspaces` lists them):

```markdown
---
name: work-ticket
description: Take one unblocked ticket from the Dana4 board, work it on its own branch, open a PR and move the ticket to in_review.
---

Use the Dana4 skill. Workspace: ws:abc.

1. If you were given a ticket number, take that one. Otherwise read the board and
   pick the `todo` ticket with the lowest number that has no assignee and no failed
   blockers. If there is none, say so and stop.
2. Read it with `task-get` and move it to `in_progress` with `task-set-status`.
3. Create a worktree on branch `ticket/<number>`, from the latest main if the
   branch is new.
4. Do what the description asks and nothing else. Check its "Done when" line.
5. Commit, push, open a PR and add the `ready-for-review` label (create the
   label if it's missing).
6. Comment on the ticket (`msg-send --document-id <its document_id>`) with the PR
   link and what you did.
7. Move the ticket to `in_review`. Never to `done`.

If you can't finish (a question only a person can answer, a broken setup), comment
with what is missing and move the ticket to `backlog`.

Follow-up work you find is a new `todo` ticket, with `--blocked-by` if it has to
wait.
```

Moving a ticket to `backlog` parks it: it drops off the agent's board, so the loop
doesn't pick it up again until you move it back to `todo`.

## How does a ticket get to done?

A second skill, `.claude/skills/review-prs/SKILL.md`, is the only place where merging
is allowed:

```markdown
---
name: review-prs
description: Review open ticket PRs, merge the ones reviewed clean and mark their Dana4 tickets done.
---

Use the Dana4 skill. Workspace: ws:abc. Only look at open PRs labelled
`ready-for-review` on a `ticket/<number>` branch. Create the `needs-input` label if
it's missing.

For each one:

- No comment saying `clean sha=<current head>`: have a subagent run
  `/code-review high --fix` on the branch, and push its fixes. If nothing is left
  unfixed, comment `clean sha=<new head>`. Otherwise list what is left, and swap
  the label for `needs-input`.
- Clean at the current head, checks passing, no open threads and no conflicts:
  `gh pr merge <n> --squash --delete-branch --match-head-commit <sha>`, then move the ticket with that number
  to `done`.
- Anything else: swap the label for `needs-input` and say why.
```

The commit sha is the important bit. A push after the review makes the old "clean"
comment stale. The review's own fixes are not reviewed a second time, and a merge is
hard to undo, so read this skill twice before you let it run unattended.

When a PR is marked `needs-input`, deal with it and swap the label back to
`ready-for-review`.

If you want to approve every merge yourself, add this line to the skill: "Only merge
PRs that also have the `approved` label, which only a person adds."

## How do you run the factory in a loop?

The third skill, `.claude/skills/work-loop/SKILL.md`, alternates the other two:

```markdown
---
name: work-loop
description: Run review-prs and work-ticket until the Dana4 board has nothing left that can move without a person.
---

You are the only one who picks tickets. One iteration:

1. Run `/review-prs`.
2. Read the board and take up to three unblocked `todo` tickets. Move each to
   `in_progress`.
3. Start one subagent per ticket, in parallel, and have each run `/work-ticket` with
   its ticket number. They never ask the user: they park what needs a person, as the
   skill says.

Stop when there is no unblocked `todo` ticket and no open PR labelled
`ready-for-review`, when an iteration changes nothing, or after 30 iterations.

Then report what was merged, what was worked, and what is waiting on a person.
```

This is where the swarm comes from: one session hands out the tickets, and each
subagent works in its own worktree. In the example above, the API and the UI get
built at the same time. If two tickets would edit the same files, make one block the
other.

Start it with `/work-loop`. Merging a PR moves its ticket to `done`, which unblocks
the next ones, so the two skills feed each other.

You can follow along on the Dana4 board, and step in by moving a card or commenting
on a ticket.

## What should you watch out for?

- Run one loop per board. Moving a card to `in_progress` isn't a lock, so two loops (say, on two machines) can pick the same ticket.
- Blockers stop the agent from being offered a ticket. You can still move a blocked card by hand.
- The board lists up to 20 tickets per column, newest first.
- If a session dies mid-ticket, the card stays in `in_progress`. Move it back to `todo`. The next run may find the `ticket/<number>` branch already there.

Give this a try on a feature small enough to fit in five tickets.

## Where can you read more?

- [Dana4 plugin for Claude Code](https://github.com/dana4labs/claude-dana4)
- [Claude Code skills](https://code.claude.com/docs/en/skills)
