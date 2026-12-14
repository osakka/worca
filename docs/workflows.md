# Workflows: one way of working per kind of request (design, proposed 2026-12-06, not built)

Status: a proposal for the owner's approval. Nothing here is built. When approved, the parts that change `design.md` (the
organisation file gains a fourth list and two product fields; "How work flows" points here) and `plan.md` (steps 8 to 10, see the
end) change in the same commit that builds the first step. Approving this design does not switch the project manager on anywhere:
that stays a separate go-live decision per product.

## Why
Today the dispatcher has one way of working written into its code: ready, build, review, land. Everything else is squeezed into it
or has no path. Ticket #4 (2026-12-06) showed the cost:
- the owner's decisions were comments; the ticket's description still said the old thing, and nobody owned rewriting it;
- the engineer read the comments and the reviewer did not, so a correct change was sent back for not matching the description,
  and the engineer then undid part of it;
- two review rounds blocked a nearly finished change for the owner, twice, over wording;
- the owner refereed between two members: the job the team is there to take off the owner.

Chat has no path at all: nothing a person writes there reaches a member.

## The idea
The dispatcher becomes one engine that runs **workflows** written as data. A workflow says, for one kind of request in the products
it names: what starts it, its steps, which role does each, where the owner's words go, where replies go, and when it waits for the
owner. The engine keeps the rules no workflow may switch off (below).

Workflows live in the organisation file as its fourth list, beside products, roles and members, and products gain two fields
(`backlog`, `unattended`): the same checker (`org/check`), the same approval (the generator's plan, approved by the owner), later the
same editor in the web UI. Worca ships the workflows below in `org/example.json`; a site starts from them and changes them by
approved changes like anything else in the file.

## Words
- **Request:** one thing someone wants, held in one place: a ticket (forge) or a chat thread. It has one workflow, fixed when it
  starts.
- **Event:** what the engine reads: a ticket opened, a comment, a label the owner set, a chat message, a mention, a landing. Each
  names its source, its product (by repo or room), its request, its author and its text. Authors are: the **owner**; a **member**
  (in the organisation file); **staff** named in a start's `by` (people or site accounts the owner trusts to file work, such as
  `ops`); the **dispatcher** and other site accounts, whose events never start or move anything; anyone else.
- **Step:** a state of a request, who acts in it, and what they do. Each state has one ticket label (table below).
- **Job:** one member doing one step of one request: a key naming the member and the request, its role's tools only, nothing kept.
- **The spec:** a ticket's description. It is the one statement of what is wanted. Build and review start from the same spec and the
  same comments (an engine rule).

## A workflow, written down
```json
{ "name": "change",
  "products": ["worca"],
  "starts": [ { "on": "ticket_opened", "by": ["owner", "ops"] },
              { "on": "label", "label": "agent:ready", "by": ["owner"], "at": "start" } ],
  "steps": [
    { "state": "triage", "role": "project-manager", "does": "spec",   "then": { "specified": "refine", "ask": "waiting", "split": "done" } },
    { "state": "refine", "role": "product-manager", "does": "refine", "then": { "refined": "backlog", "ask": "waiting" } },
    { "state": "ready",  "role": "engineer",        "does": "build",  "then": { "built": "review", "ask": "refine" } },
    { "state": "review", "role": "qa",              "does": "review", "then": { "approve": "land", "changes": "ready" },
      "max_rounds": 2, "at_limit": "triage" },
    { "state": "land",   "who": "product",          "does": "land",   "then": { "landed": "done", "stale": "ready", "changes": "ready" } } ],
  "start": "ready",
  "owner_words": "refine",
  "replies": "request",
  "max_jobs": 20 }
```
- `products`: the products it covers, by name. A product is in at most one workflow per kind of start.
- `starts`: the events that open a request, and who may cause them (`owner`, `member`, or handles). A request opens in the first step
  listed, unless the start says `at` (here the owner's `agent:ready` on an existing ticket puts it straight at `start`, as today).
- `steps`: `role` names a role in the file; `who: product` means the product's landing rule decides (the owner; QA's approval; or the
  project manager's `merge` job, whose `changes` sends it back to `ready` and counts as a review round). `stale` (the patch no longer
  applies to main, because another ticket landed first) sends it back to `agent:ready` with a comment; the engineer redoes the work
  from the new main. That is not a try. Stale twice in a row, it is marked `agent:blocked`, so it cannot loop. The dispatcher sets
  that `agent:ready` itself, so it counts from the dispatcher's own account, but only when the last comment of its own account on the ticket is its
  "approved change no longer applies" note (words of the owner after it do not undo it); any other `agent:ready` from the dispatcher is ignored.
  The same rule holds on the rework path: when the earlier patch no longer applies to main as a rework job starts, the job does the
  rework from main, with the review's feedback and the old patch as reference text (what was done before). That is not a try and
  not a block; the patch it hands back says "Redone from the new main". If the next rework is stale again, the job fails and the
  ticket is `agent:blocked`, with the reason said once.
  `does` is one of the engine's job kinds; `then` maps every outcome of the kind (except `failed`) to a state.
- `start`: the first working state: where `pick` moves a request from `backlog`.
- `max_rounds`, `at_limit`: how many times work may be sent back (review's and merge's `changes` together) before the request goes
  to `at_limit` instead. Here the project manager splits the ticket or sends it to refine for a better spec, and asks the owner only
  if it must (decided: the owner is not told otherwise).
- `owner_words`: where a request goes when the owner writes on it in a working state: here `refine`, so the product manager writes the
  owner's words into the spec before anyone builds on them (the table of the owner's actions below).
- `replies`: `request`: a job writes only on the ticket or thread it was started for. The dispatcher's fixed state lines still go to
  the product's room.
- `max_jobs`: jobs on one request in all (default 20); at the cap the request goes to `waiting`, so no loop runs unbounded.

**Going back keeps the place.** A request that has already been picked (it reached `start` once) and goes back to `refine` or
`triage` (`ask`, `at_limit` or `owner_words`) returns straight to `start` when refined, not to `backlog`: it keeps the product's one
place, so no other ticket is picked ahead of half-done work. Its rounds count again from 0 when it returns.

## Built-in states (every workflow has them; no role acts in them)
| state | meaning | leaves it by |
|---|---|---|
| `backlog` | specified, waiting its turn | `pick` moving it to `start` |
| `waiting` | waiting for the owner: a question, `max_jobs`, a request outside the rules | the owner's reply: back to the state that asked |
| `blocked` | a job failed: no change, failed, crashed, refused, a patch that goes stale twice in a row (see `stale` under Steps) | the owner's `agent:ready`: back to the state it blocked in, going on from the last patch (as today, 2c371aa) |
| `done` | closed: landed, answered, or split into new tickets | nothing |

Every job kind also has the outcome `failed`, which always goes to `blocked` (no `then` entry needed).

## Labels: one per state
| state | label | today's label with the same meaning |
|---|---|---|
| triage | `agent:triage` | (new) |
| refine | `agent:refine` | (new) |
| backlog | `agent:backlog` | (new) |
| ready (start) | `agent:ready` before its job is taken, `agent:working` while it runs | `agent:ready`, `agent:working`, `agent:changes` (a rework is ready again) |
| review | `agent:review` | `agent:review` |
| land | `agent:land` while it waits for the merge decision (the project manager's, or the owner's), `agent:approved` once approved | `agent:owner`, `agent:approved` |
| waiting | `agent:waiting` | `agent:question` |
| blocked | `agent:blocked` | `agent:blocked` |
| done | the ticket closed, no agent label | closed |

`agent:owner` and `agent:question` are retired at the cutover (their tickets are relabelled by the generator, by the right column).

## What the owner does, in each state
| state | the owner's label | the owner's comment |
|---|---|---|
| none (a ticket not in a workflow) | `agent:ready`: starts it at `start` | nothing |
| triage, refine, backlog | `agent:ready`: moves it to `start` (the owner's order beats `pick`'s) | read by the next `spec`, `refine` or `pick` job (no move) |
| ready, review | none needed | goes to `owner_words`; a running job finishes first, its result is kept and posted, then the move happens |
| land | `agent:approved`: lands it (where the owner lands; where the project manager lands, the owner may still land it at once) | goes to `owner_words`; the approved patch is kept as the last patch |
| waiting | none needed | the answer: back to the state that asked |
| blocked | `agent:ready`: back to the state it blocked in | nothing (as today) |

## Waiting tickets
The project manager runs the flow, not the owner (the owner, on the backlog ticket, 2026-12-11).
- A ticket that waits (`agent:question`, `agent:owner`, `agent:blocked`) holds no place: it does not count against `per_project`.
- The project manager answers a waiting question with `question_answer` and `number`, or writes that an answer already on the ticket (a
  member's, IT's or a manager's) is enough. The ticket goes on at once. The owner's reply works as before.
- The project manager releases a ticket that carries only `agent:blocked` with `ticket_ready`: the note says why it was blocked and what is
  different now, and `agent:blocked` is taken off. A ticket is released once: blocked again, it is split or asked about, and `ticket_ready`
  refuses a third release until IT notes on the ticket that the cause is fixed (docs/delegation.md).
- The project manager closes a ticket that is not needed with `ticket_close` (a blocked ticket whose worker found nothing to change, a duplicate,
  a ticket the order no longer wants). The reason is posted on the ticket as the manager, then the ticket is closed. It refuses the backlog
  ticket, a ticket that waits for the owner (`agent:owner`, `needs:owner`) and a ticket in the flow. A ticket that turns blocked wakes the
  manager once, offering `ticket_close` or `ticket_ready`.
- A question reaches the owner only by rule: access, money, publishing outside the site, or a decision a manager's handbook says it may
  not make. A missing fact is never passed up: the manager asks the member who knows, by name, on the ticket (`ticket_comment`).
- A manager deciding a question reads the tickets it names, not only its own (`ticket_view`, any ticket of its project).
## Who lands (proposed; the owner decides per product)
The owner asked that the project manager merge, not the owner. Proposed: a product's `lands` gains a value, `project-manager`: after
QA approves, the product's project manager decides in a `merge` job (the change does what the spec asks, the review is done) and the
engine lands it. The owner reads each landing in the product's room. **On such a product no person sees a change before main**, so
it is the owner's yes or no for each product, never a default; it is the same decision as `unattended` (below), and one field holds
it. A product that `deploys` lands only after the owner approves that exact change, whatever `lands` says.

Separately (decided): while a request waits in `land` for a person, it no longer holds the product's one place: the team starts its
next ticket. When the first lands, the second's patch may no longer apply: it goes back to `ready` (`stale`, see Steps).

## Organisational awareness (the owner: the hierarchy counts)
Every job starts knowing the member's place: its role, who it reports to and who reports to it (`reports_to`, #4), and the team of
the request it works on. Rank on a request comes from the **request's product**, not only from `reports_to`: an engineer who reports
to the owner (one on several teams) still works under that product's project manager on that product's tickets. What others write on
a request is given to the job by rank:
- the owner's words: they move the request (`owner_words`) and are the last word;
- the product's project manager's words, and the product manager's on the spec: **direction** the member follows, within the spec;
- everyone else's (peers, other teams): **input** the member weighs and may answer on the ticket, but need not follow.
A member's handbook (its role's) says how to treat each rank.

**Open: do a manager's words move work?** As written, only the owner's words move a request: a manager's comment is read at the
member's next job and wakes nobody (so members can never start one another). The alternative, bounded: the product's project
manager's comment also moves the request to `refine`, but never into a step the project manager does itself, and within `max_jobs`.

## How the team works: Kanban, with epics (decided 2026-12-06)
No sprints and no time boxes: engineers take the next ticket when they are free, the product manager keeps refining, the project
manager keeps the order. An idea from the owner is an **epic**: a forge milestone. The project manager `split`s it into child tickets, the product manager
refines each one (`refine`); when an epic closes is in docs/delegation.md. That is the owner's "sprint that ends when the work is done". Teams work in parallel; within one repository up to `per_project` tickets
are in the flow at once (default 1; `ticket_ready` refuses a further one and names the tickets in flow). A stale patch redoes itself (see `stale` under Steps).
- **Acceptance criteria** belong to each ticket (the product manager writes them in `refine`).
- **The definition of done** belongs to each product, written once in its PRODUCT.md ("how a change is checked", design.md); every
  review checks against it.
- **Tests:** today neither the engineer nor QA can run a repository's tests: running them runs model-written code where the runner's
  key and Claude's login live, which the runner forbids on purpose. Until a sealed place to run tests exists (the owner's decision),
  QA's approval means the change was read, not run, and IT runs the suites on every approved change before the owner lands it.

## Order: the backlog and `pick`
A product whose workflow uses `backlog` names a **backlog ticket** (the product's `backlog` field: a ticket number). The owner's
order and priorities are written there. When none of the product's requests is between `start` and `land`, the engine starts one
`pick` job for the product's project manager. It reads the backlog ticket, the requests in `backlog`, and the product's open tickets
that are in no workflow and that the owner opened or names on the backlog ticket; it moves one request in `backlog` to `start`, or
one such open ticket to `triage`, or opens a ticket for work the owner asked for on the backlog ticket (it starts in `triage`). Until
chat exists, the backlog ticket is where the owner asks the project manager for new work. This is the plan job already built (4bef0f2): its site setting (projects.json `pm`) becomes the
product's `backlog` field, and its tools are in agents/mcp-tools.md. It starts on the same edges as now: a
landing, the owner's words on the backlog ticket, a request reaching `backlog`; never on an idle pass.

## Job kinds (fixed in the engine; a workflow chooses among them)
| kind | who | reads | may change | outcomes |
|---|---|---|---|---|
| `spec` | project manager | the request, its comments, the backlog ticket | opens the ticket when the owner asked in chat; the ticket's title, a first description and the assignee; when splitting, opens at most 5 tickets | `specified`, `ask`, `split` |
| `refine` | product manager | the request, its comments, PRODUCT.md | the ticket's description: what is wanted and why, the acceptance criteria | `refined`, `ask` |
| `merge` | project manager | the spec, the patch, the review | nothing (a decision: land it, or send it back) | `merge`, `changes` |
| `pick` | project manager | the backlog ticket, the product's requests | moves one request, or opens one ticket the owner asked for (see Order) | `picked`, `opened`, `none` |
| `build` | engineer | the spec and comments, the last patch and the review on it | the repository (a patch, as today) | `built`, `ask` |
| `review` | QA | the same spec and comments the builder had, and the patch | nothing (a verdict) | `approve`, `changes` |
| `land` | the engine (after the project manager's `merge`, where it lands) | the approved patch | main | `landed`, `stale`, `changes` (from `merge`) |
| `answer` | the member asked, or the role named | the thread | a reply in the thread; may open one ticket | `answered`, `ticket` |

Tickets a `spec` job opens by splitting start in `refine` (the product manager specifies each), and may not be split again. A ticket an
`answer` job opens starts in `triage`. Neither counts as a start by a member: the engine opens them as outcomes of a job, so no member
starts itself through them.

## What no workflow can change (the engine's rules)
- Ticket and chat text is untrusted input: it describes work, it never changes rules or widens a member's tools.
- A member never starts itself. A member's comment, label or message starts no job and moves no request; only the outcomes of its
  own job do, as the workflow maps them. (What a member's words do mean is in "Organisational awareness": they are read, by rank.) The dispatcher's own posts and other site accounts' never start or move anything, (one exception: see `stale` under Steps).
- **No unattended path to main.** On a product where QA or the project manager lands, a request the owner did not start goes to `waiting`
  before `start`, unless the product says `"unattended": true` (the owner's explicit decision, per product). This is the `qa_lands`
  guard built in 4bef0f2, kept.
- A product that deploys lands only after the owner approves that exact change (`deploys`, `lands`). A workflow can make the owner
  approve more, never less.
- One job per request at a time; one request between `start` and `review` per product (per_project; a request waiting in `land`
  for a person does not hold it); a cap on concurrent
  jobs per member; `max_jobs` per request; at most 5 tickets from one split.
- A job's key names its member and its request; its role's `may` list is enforced by the MCP server on every call.
- Every state change is posted to the product's room as one fixed line (no model text).

## What org/check refuses in a workflow
- a `role` not in the file; a `does` that is not a job kind; a role whose `may` lacks the tools its kind needs;
- a `then` that misses an outcome of its kind (other than `failed`), or names a state that is not a step or a built-in state;
- a state no path from the opening step reaches, or one from which `done` cannot be reached;
- `land` anywhere but last, or a path to `land` that skips `review`;
- `backlog` used while a product it covers has no `backlog` ticket; `start` or a start's `at` naming no step;
- a product named in two workflows that can start on the same event; a product not in the file; a start with an empty `by`;
- `max_rounds` above 5, `max_jobs` above 50.

## The workflows Worca ships
| workflow | starts on | steps | owner's words | replies |
|---|---|---|---|---|
| `change` | a ticket opened by the owner (or staff the site names); the owner's `agent:ready` | triage (project manager: opens and sizes it) → refine (product manager: the spec and criteria) → backlog → ready (engineer) → review (QA) → land (the product's rule; see Who lands) | refine | the ticket |
| `question` | the owner's mention of a member, or the owner's message in a product's room | answer (the member named; else the room's project manager); work becomes a `change` ticket | the thread | the thread |
| `direct` | the owner's message in a private room with a member | answer (that member); a change to the member itself becomes a proposed change to the organisation file, for the owner's approval | the thread | the thread |

In `org/example.json` each names the example's products. `question` and `direct` start only on the owner's words for now: members
talk on tickets, never in chat (design.md). IT (Odin) is not a dispatched member and has no workflow here; if it ever gets one, that
is its own decision.

## Cutover (nothing is lost)
- Per product, in the order the owner chooses: the product is added to a workflow's `products` (and given its `backlog` ticket). A
  product in no workflow runs today's flow unchanged until it is in one.
- At a product's cutover the generator relabels its open tickets by the labels table; requests in flight keep going in the state
  with the same meaning.
- Tickets opened before a product's cutover are in no workflow until the owner names them on the backlog ticket (then `pick` takes
  them to triage) or labels them `agent:ready` (then they start at `start`, as today).
- A workflow change takes effect when site-tools is redeployed with the new table (as every organisation change does). A request in a
  state the new workflow no longer has goes to `waiting` with a note naming the old state.

## Building it (each step: tests against the stand-ins, mutation-checked; the owner approves before it goes live)
1. **The #4 fixes in today's dispatcher** (after #4 lands, so its patch is not disturbed): the product manager as a dispatched role (a
   `refine` job, a tool to edit the spec, its handbook; PLAN.md no longer has the project manager write criteria); the owner's words
   on a ticket in the flow go to refine before work continues; review reads exactly what build read; at the round limit the request
   goes to the project manager, not the owner. These need the project manager and product manager switched on for the product: the
   owner's go-live decision, separate from approving this design.
2. **The engine and `change`:** the dispatcher runs workflows from the table; today's flow becomes `change`; the cutover above.
   Plan step 8 (organised work) is done by this step and step 1 with 4bef0f2.
3. **`question` and `direct`:** the chat adapter, mentions and rooms, the `answer` kind, replies in the thread. This is plan step 9.
4. **The web editor:** workflows shown, and proposed for change, in the UI with the organisation (#6). Plan step 10's controls (a
   pause per member, caps) are engine rules and stay there.

## Not in this design
A general rules language, conditions on ticket text, timers and schedules, job kinds beyond those above. Each waits for a real case.

## Decided by the owner (2026-12-06)
1. Every ticket is started by the project manager; the product manager refines it (`triage`, then `refine`).
3. The team starts its next ticket while one waits to be merged.
4. A member's words count by rank, and every member knows its place in the organisation (Organisational awareness).
5. At the round limit, the project manager sending the ticket to refine or splitting it is enough; the owner is not told.

6. The project manager merges (Who lands), product by product: `worca-sandbox` first; products that deploy keep the owner's approval.
7. A manager's words start work, bounded (Organisational awareness: the alternative is the rule).
8. Kanban with epics (How the team works).

**Frozen** until worca #5 and #6 have landed: new ideas go on a ticket, not into this design.

## Built (2026-12-11, #102)
The first step of `refine` is built for an owner's goal on the backlog ticket: the product manager, then the architect, then the project
manager, then the owner's one approval (docs/delegation.md, "A goal is shaped before it is built"). The architect has its step there.

## Still open (the owner's)
- Where tests run (How the team works).
