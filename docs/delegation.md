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

## Routing

| event | decides first | if they cannot decide |
|---|---|---|
| An engineer's question about **what** or **why** (the need, acceptance criteria) | the product manager | one level up |
| An engineer's question about anything else (order, scope, how, other teams) | the project manager | one level up |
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
organisation, the manifesto or a member's notes, and approving a milestone.

**A question reaches the owner only by rule:** access, money, publishing outside the site, or a decision a manager's handbook says
it may not make. A missing fact is never passed up: the manager reads the tickets the question names (`ticket_view`, any ticket of
its project) and, if the fact is still missing, asks the member who knows, by name, on the ticket (`ticket_comment`), then decides
with what it has.

## How it is safe
- **An answer is a tool call, not a comment.** A manager uses `question_answer` or `question_escalate`, and site-tools writes the
  marker as that member. A comment, or ticket text claiming a manager's authority, never counts as a decision.
- **The engineer names the kind of question** (a question starting `WHAT:` is about what is needed; anything else is `other`), so who answers is never a guess.
- **Every loop is bounded.** At most 3 questions per pickup, as review rounds are. An answer wakes only the engineer. An escalation
  reaches each level once per question. Nothing a manager does wakes another manager's job.
- **Review rounds have a hard cap.** The rounds of one pickup are bounded as above, but a manager's decision starts a new pickup. So the
  total of CHANGES reviews over every pickup is also capped: `max_rounds_total` in projects.json, default 8. At the cap the ticket goes
  to the owner (`agent:owner`) with the count, the tokens of all patches and reviews and the last review's blocking points, and
  it is counted (Metrics in docs/design.md). A manager cannot extend or reset it; it can propose a split. Marking the ticket
  ready again does not reset it either: the owner raises `max_rounds_total` to give the ticket more rounds.
- **It is measured.** Every time the owner is needed, and why, is counted (Metrics in docs/design.md), so the dashboard shows
  whether the owner is still the bottleneck.

## What changes
- **Organisation file (owner approves the plan):** product managers and project managers get `question_answer` and
  `question_escalate`; project managers get the milestone tools (#16) and `review_decide`; engineers' question tool takes a kind.
- **Manifesto and handbooks (owner approves):** "ask one question and stop" becomes "ask your product or project manager". Each
  manager's handbook says what it decides and when it escalates.
- **Dispatcher:** routes by `agents/routing.json`. Managers wake on questions, escalations, stuck reviews and empty milestones. The
  project manager also wakes on: a landing; the owner's comment on the backlog ticket or on a ticket not yet in the flow; a ticket the
  owner opened; a ticket that starts waiting on the owner (`agent:owner` or `agent:blocked`), once per wait; a ticket that leaves the flow in any
  other way (it waits, is closed by hand, loses its label), which frees a place; and a comment of IT (`feedback_from`) on the backlog ticket, where the order is
  changed. The handbook (roles/project-manager.md) says what it does then: one plan job fills every free place (`per_project`), one ticket per
  free engineer, never two on the same files, and the reply says which it started and why the others wait. The dispatcher wakes it once per wait and decides nothing else: the project manager decides what is free (it
  skips tickets the order puts after the waiting one, and tickets on the same files), and if none is, it starts nothing and says why in
  its one-line reply on the backlog ticket. The tests prove the wake, not the choice. A ticket that waits (`agent:question`, `agent:owner`, `agent:blocked`)
  does not count toward `per_project`. The project manager may answer a waiting `agent:question` ticket of its project with
  `question_answer` and `number`, or say that an answer already on it is enough; the ticket goes on at once. The owner's reply works as before.
- **All five project managers and product managers switched on**, each team with its backlog ticket.
- **Test step in the same batch**, so engineers and QA run the tests: without it most tickets still end stuck.

## Switching it on
`"delegation": true` in the site's projects.json, and `"feedback_from"`: the logins whose findings reach the engineer as feedback (IT).
The roles that decide need `question_answer`, `question_escalate`, `ticket_view` and `ticket_comment` in their `may` (the organisation file).

## Rollout
1. Built switched off by config, tested with the stand-in.
2. Proved in worca-sandbox:
   - a question resolved with no owner comment;
   - a forced disagreement escalated exactly once;
   - ticket text claiming a manager's authority changing nothing.
3. Switched on one team at a time. hibr goes first, once its running job is done.
