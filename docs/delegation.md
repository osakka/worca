# Delegation: who decides what, and where it goes when they cannot

The owner sets goals and approves what cannot be undone. Everything else is decided inside the team, and reaches the owner only when
the team cannot decide. One table below routes every event the dispatcher used to send to the owner. It is data (`agents/routing.json`),
so the dispatcher, the handbooks and the workflow page (#8) all read the same rules.

## The milestone is the unit of delegation
1. The owner gives a goal on the team's backlog ticket, in plain words.
2. The project manager and the product manager turn it into a milestone: its goal, how to tell it is reached, and its tickets.
3. The owner approves the milestone once ("approve").
4. Inside an approved milestone the project manager makes tickets ready and answers questions. The owner hears when it is
   done, and when something is escalated. A milestone is closed when its tickets are closed and the owner agrees: the project manager
   reports that its tickets are closed, and the owner closes it.

A ticket outside any approved milestone is not made ready by anyone but the owner.

## One approved milestone at a time
A product has at most one approved open milestone (the owner, 2026-12-13: a single milestone at a time keeps the team focused).
- **The marker.** A milestone is approved when its forge description starts with `<!-- agent-approved -->`. Only the dispatcher
  writes it: when the owner approves a shaped goal, the first of the goal's milestones (the lowest id made after the goal came) gets
  it. Members make milestones without it (`milestone_create` neutralises the marker), so a made milestone is a proposal until
  approved. The milestone's open and closed tickets are the one source of "done": no counter is kept.
- **A second approval is refused.** While an approved milestone is open, the owner's approval of a goal marks nothing: the
  dispatcher says so on the backlog ticket and the goal keeps waiting. The owner approves again once the milestone is closed.
- **`ticket_ready`** starts only a ticket of the approved milestone, and one whose body has a line that starts with `broken-main:`
  (a fix for something broken on main) or `outage:`. A product with no approved open milestone starts any ticket, as before.
- Not here: the proposal of the next milestone and the done report when all tickets are closed (#562). Sprints, support, on-call,
  KTLO and tech debt come later.

## Products first
Worca's own backlog serves the products. A Worca ticket is started only if it is one of these:
- an outage;
- the owner's own decision;
- a fix for a stall measured on a product and named on the ticket.

Everything else on Worca's backlog waits. Product project managers order their own milestones, features and improvements as before.
The project manager's handbook (`roles/project-manager.md`) links here.

## A goal is shaped before it is built
This is the first step of `refine` in docs/workflows.md, built in the dispatcher; there is no second design.
1. The owner writes a goal on the team's backlog ticket: a comment with a line that starts with the goal word (`goal:`, in
   `agents/routing.json`), or the owner's recorded word from chat with such a line. Text by anyone else starts nothing.
2. Three jobs follow, one at a time, in this order, each a bounded plan-kind job on the backlog ticket, and each result is posted on
   that ticket as the member who did it: the **product manager** (who it is for, what changes, how to tell it is reached, milestones that
   follow from each other), then the **architect** (where each part belongs, the one source of each fact, what is removed, which parts
   touch the same files), then the **project manager** (the milestones and tickets, with the order written down: each milestone says what
   it waits for). Their roles are in `agents/routing.json` (`goal`); their handbooks say what each does.
3. The dispatcher moves on only when the step's result is on the ticket. A step that gives no result stops the goal, said on the
   ticket; the owner may give it again. A member with no role on the repo skips its step.
4. Then the goal waits for the owner's approval: a comment of the owner's with one of the approve words (`approve_words`). Until then
   `ticket_ready` is refused for the tickets of the goal's own milestones (those made after the goal came) and for tickets in no
   milestone. A ticket in a milestone made before the goal, one the owner already approved, starts as usual: a goal waiting
   never holds approved work (worca#604). After the approval the owner is not asked again.
5. A goal is shaped once: while a goal is in hand no other goal starts, and each comment counts once.

## Parallel stories
A story runs beside the other stories of its product unless it is tagged `serial` (`org/labels.json`; #434 reversed #383's default, the owner's decision of 2026-12-15).
- Without the tag the dispatcher starts the story while other untagged stories of the product are being worked, up to `per_project`.
- With it the story runs alone: the dispatcher never starts it while another story of its product is being worked (a work or review job queued or taken), and starts no other story beside it. The rule is `jb_project_busy` (`agents/jobs.lib`); the job carries it as `parallel` (0 for serial).
- A story must run alone when it touches the same files or modules as a story it would run with, or waits for it. When a goal is shaped (step 2), the architect names those stories and says why in one line each; the project manager sets `serial` on those tickets. The owner may set it on any ticket.
- The tag counts only from the owner or the project manager of the repository, the member whose role is `project-manager` (the one who set it last, read from the ticket's history). Any other setter's tag, the architect's included, is taken off and the ticket says so once.

Not built here: a goal passed on by the project manager, and a goal on a ticket other than the backlog ticket.

## Routing

| event | decides first | if they cannot decide |
|---|---|---|
| An engineer's question about **what** or **why** (the need, acceptance criteria) | the product manager | one level up |
| An engineer's question about **the site** (`site`): a test box, a tool, access within the site, a snapshot, the forge | the first IT login (`feedback_from`) that is a member whose role may `question_answer` (the maintainer, `odin`): a decide job, as for a manager, no manager first. When no IT login is such a member, IT is asked once on the ticket and its comment is the answer | the maintainer passes up with `question_escalate`; only what is the owner's goes to the owner: access outside the site, money, publishing, hardware. It says it cannot yet do a platform read or a deploy and names the ticket (#261, #39); it never leaves the question unanswered. IT passes up to the owner only what is the owner's: access outside the site, money, publishing |
| An engineer's question about **a design choice** (`design`, a `QUESTION: DESIGN:` line): where a part runs, how the parts fit, which interface or format | the architect of the repository (a decide job) | one level up |
| An engineer's question about anything else (order, scope, how, other teams) | the project manager | one level up |
| A worker says the work is already done (`already-done`, an `ALREADY DONE:` line) | QA confirms it (a review with no patch); an approval closes the ticket | changes go back to the engineer |
| A worker finished with no change (`no-change`) | the project's project manager (a decide job, as for a question): releases the ticket, rescopes it, or passes it up with a reason | one level up |
| A ticket blocked (`agent:blocked`) | the owner, or IT (`feedback_from`): either releases it by setting `agent:ready`. The dispatcher itself releases a block caused only by tooling, once (docs/design.md, "Tooling failures"). IT releases only a block caused by tooling (the dispatcher's last note carries `<!-- agent-tooling -->`: a runner lost, the forge refusing or damaging a post) that does not wait on the owner (`needs:owner`, `agent:owner`); IT starts no ticket that is not blocked. A ticket the project manager released twice is refused a third release (`ticket_ready`) until IT records on it that the tooling cause is fixed: a comment that starts with `<!-- agent-cause-fixed -->` and says what was fixed. That allows one more release, counted from zero again, and the note stays on the ticket for the project manager and the owner | |
| Review stuck: the review rounds are used up | the project manager: accept, rewrite the ticket, or split it (see Review rounds have a hard cap) | one level up |
| No member can do the job | the project manager: assign someone | one level up (it needs an org change) |
| Make a ticket ready | the project manager, inside an approved milestone | the owner, outside one |
| A milestone has nothing ready left | the project manager: ready the next ticket, or report it done | one level up |

"One level up" is the decider's `reports_to` in the organisation file. Today product managers report to their project manager,
and project managers to the owner. So a question goes product manager, then project manager, then owner, at most.

**Disagreement.** The person who decides first answers. If the answer touches the other manager's area, that manager is asked too.
If they differ, it goes one level up with both positions written out. Nobody negotiates in circles.

## Always the owner's, never delegated
Anything that cannot be undone, anything that widens access or exposure, spending money, publishing outside the site, changes to the
organisation, the WOW (`WOW.md`) or a member's notes, and approving a milestone.

These are the reasons, and `owner_reasons` in `agents/routing.json` is their one list. Every path that labels a ticket `agent:owner`
or asks the owner names one (`jb_setlabel` refuses `agent:owner` without it), the portal counts each ask by it (`worca_owner_touch`,
Metrics in docs/design.md), and a test holds the paths to the list:
- `access`: access outside the site, or access widened;
- `money`: spending money;
- `publishing`: publishing outside the site; a landing the owner does (the project says the owner lands);
- `irreversible`: anything that cannot be undone;
- `organisation`: a change to the organisation, the WOW (`WOW.md`) or a member's notes, text the owner must approve (`owner_yes`), or a role the organisation lacks;
- `milestone`: approving a milestone;
- `manager_limit`: a decision a manager's handbook says it may not make, such as raising the review cap (`max_rounds_total`).

A tool that failed is none of these. A failed call of site-tools, `box` or a snapshot is tooling: the dispatcher retries the job
(docs/design.md, "Tooling failures"), and the engineer never asks about it. A question that names site-tools, `box`, a snapshot
or a key is a `site` question, whatever prefix it has (the runner decides). The dispatcher's own tooling alarm goes to IT
(`feedback_from`) and the #it room, never to the owner. A manager's decide job that ends with no decision is asked again, up to
`max_decide_failures`; then the ticket is blocked as tooling, which IT releases.

**A question reaches the owner only by rule:** access, money, publishing outside the site, or a decision a manager's handbook says
it may not make. A manager passes it up with `question_escalate` and names the reason. A missing fact is never passed up: the
manager reads the tickets the question names (`ticket_view`, any ticket of its project) and, if the fact is still missing,
asks the member who knows, by name, on the ticket (`ticket_comment`), then decides with what it has.

## How it is safe
- **An answer is a tool call, not a comment.** A manager uses `question_answer` or `question_escalate`, and site-tools writes the
  marker as that member. A comment, or ticket text claiming a manager's authority, never counts as a decision.
- **A decision is never "go on" for a ticket that cannot go on** (#426). `question_answer` also takes `waits_for` (#N: the ticket is blocked, the note
  names #N, no work job is queued, and the dispatcher releases it once when #N closes: `release_parked` in `agents/dispatch`) and `done` (the ticket is
  closed with the manager's evidence, and every `agent:*` label is removed; the owner's word "close" does the same). Both also work on a ticket that
  carries `agent:blocked`; a plain answer on a blocked ticket is refused (use `ticket_ready` or `ticket_close`). A ticket whose worker ended three
  times in a row without a change (or failed), with the same text, is blocked with one note, not asked about again. `st_loops` in `agents/site-tools.hibr`
  counts the outcomes the work jobs recorded (`done_outcome`, `done_text`), not the comments. The block is the ordinary blocked-ticket wake of the project
  manager, not a wake of its own.
- **The engineer names the kind of question** (a question starting `WHAT:` is about what is needed, `SITE:` about the site; anything else is `other`), so who
  answers is never a guess. The kinds are the keys of `questions` in `agents/routing.json`; a test holds the `job_done` enum and the runner's prefixes to that list.
- **IT's comment on a waiting question is the answer**, as a manager's `question_answer` is (`CANSWERED` in `agents/dispatch`), except on a stuck review (the project
  manager's). The IT logins are `feedback_from` in projects.json, read through `jb_it`, nowhere else.
- **Every loop is bounded.** Each member is asked once per question, as review rounds are capped. An answer wakes only the engineer. An escalation
  reaches each level once per question. Nothing a manager does wakes another manager's job. Questions per pickup are not capped: each one
  goes the same way, and each is bounded by the rules above (asked once per member). A manager's decide job that ends with no decision is asked
  again, at most `max_decide_failures` times, then the ticket is blocked as tooling.
- **Review rounds have a hard cap.** The rounds of one pickup are bounded as above, but a manager's decision starts a new pickup. So the
  total of CHANGES reviews over every pickup is also capped: `max_rounds_total` in projects.json, default 8. At the cap the ticket goes
  to the owner (`agent:owner`) with the count, the tokens of all patches and reviews and the last review's blocking points, and
  it is counted (Metrics in docs/design.md). A manager cannot extend or reset it; it can propose a split. Marking the ticket
  ready again does not reset it either. Only the owner can: a word of the owner on the stopped ticket with "fresh rounds" or "more rounds"
  (`fresh_rounds_words` in `agents/routing.json`) starts the count again from that word (the dispatcher's `CTOTAL` and `CBASE`, `scan_comments`),
  and the work goes on in the same ticket, with the owner's word as feedback. The stop note (`<!-- agent-capped -->`) says so. The owner can also
  raise `max_rounds_total`.
- **It is measured.** Every time the owner is needed, and why, is counted (Metrics in docs/design.md), so the dashboard shows
  whether the owner is still the bottleneck.

## What changes
- **Organisation file (owner approves the plan):** product managers and project managers get `question_answer` and
  `question_escalate`; project managers get the milestone tools (#16) and `review_decide`; engineers' question tool takes a kind.
- **The WOW and handbooks (owner approves):** "ask one question and stop" becomes "ask your product or project manager". Each
  manager's handbook says what it decides and when it escalates.
- **Dispatcher:** routes by `agents/routing.json`. Managers wake on questions, escalations, stuck reviews and empty milestones. The
  project manager also wakes on: a landing; the owner's comment on the backlog ticket or on a ticket not yet in the flow; a ticket the
  owner opened; a ticket that starts waiting on the owner (`agent:owner` or `agent:blocked`), once per wait; a ticket that leaves the flow in any
  other way (it waits, is closed by hand, loses its label), which frees a place; and a comment of IT (`feedback_from`) on the backlog ticket, where the order is
  changed. A plan job starts only on one of these events: a pass in which none happened starts none, whatever places are free.
  The handbook (roles/project-manager.md) says what it does then: one plan job fills every free place (`per_project`),
  one ticket per free engineer, never two on the same files, and the reply says which it started and why the others wait.
  The dispatcher wakes it once per wait and decides nothing else: the project manager decides what is free
  (it skips tickets the order puts after the waiting one, and tickets on the same files),
  and if none is, it starts nothing and says why in its one-line reply on the backlog ticket.
  Every wake-up also says the newest tag of the project's repository and the time since it (`release_note` in `agents/dispatch`), so a release gap is seen unasked.
  The tests prove the wake, not the choice.
  A ticket that waits (`agent:question`, `agent:owner`, `agent:blocked`) does not count toward `per_project`.
  The project manager may answer a waiting `agent:question` ticket of its project with
  `question_answer` and `number`, or say that an answer already on it is enough; the ticket goes on at once.
  The owner's reply works as before.
- **All five project managers and product managers switched on**, each team with its backlog ticket.
- **Test step in the same batch**, so engineers and QA run the tests: without it most tickets still end stuck.

## Switching it on
`"delegation": true` in the site's projects.json, and `"feedback_from"`: the logins whose findings reach the engineer as feedback (IT).
The roles that decide need `question_answer`, `question_escalate`, `ticket_view` and `ticket_comment` in their `may` (the organisation file).
The product manager and the architect also need `ticket_read`, `ticket_view` and `milestone_list` for a goal (the owner approves that change of the file).

## Rollout
1. Built switched off by config, tested with the stand-in.
2. Proved in worca-sandbox:
   - a question resolved with no owner comment;
   - a forced disagreement escalated exactly once;
   - ticket text claiming a manager's authority changing nothing.
3. Switched on one team at a time. hibr goes first, once its running job is done.
