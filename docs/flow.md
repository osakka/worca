# How a ticket moves today

This is the flow the dispatcher runs now (`agents/dispatch`). It is fixed in code, with a few settings in
`projects.json` (rounds, minutes, who lands). Making it a checked, editable definition that this picture
is generated from is the next workflow step (`docs/workflows.md`).

```mermaid
flowchart TD
    idea([The owner opens a ticket or writes on the backlog]) --> pm
    pm["Project manager<br/>reads the backlog, writes acceptance criteria,<br/>picks the engineer"] -->|agent:ready| work
    work["Engineer<br/>(agent:working)<br/>writes a patch"] -->|patch posted| review
    work -->|needs an answer| question["agent:question<br/>waits for the owner"]
    question -->|the owner answers| work
    review["QA<br/>(agent:review)<br/>reads the patch against the ticket"] -->|CHANGES| changes["agent:changes"]
    changes -->|round 1 or 2| work
    changes -->|more than 2 rounds| blocked["agent:blocked<br/>to the project manager / owner"]
    changes -->|max_rounds_total reached, over all pickups| capped["agent:owner"]
    review -->|APPROVE| owner["agent:owner<br/>products that publish or deploy wait for the owner"]
    owner -->|the owner sets agent:approved| land
    owner -->|the owner sets agent:changes| work
    land["Dispatcher lands it on the default branch<br/>and closes the ticket"] --> next([The project manager wakes:<br/>next ticket from the backlog<br/>when it wakes: docs/delegation.md])
    next --> pm
```

## Who does what

| Step | Who | Label |
|---|---|---|
| Order the work | the owner, on the backlog ticket | none |
| Start a ticket | the project manager (`ticket_ready`) | `agent:ready` |
| Build | the engineer the project manager picked | `agent:working` |
| Check | the product's QA | `agent:review` |
| Approve | QA, where the site says `lands: qa` (Worca does); otherwise the owner | `agent:owner` → `agent:approved` |
| Land | the dispatcher | closed |

## After landing: the release

A landing does not release by itself. For a product with a `release` entry in the organisation file the landing is recorded as pending, and the dispatcher
writes one release for everything that landed, at most once every `release_every_minutes` (`projects.json`; empty or missing means 240). A ticket labelled
`release:now` by the owner or IT releases at once. A landing that waits says so on its ticket. A failed release is said on its ticket and not retried; the next
landing's release covers that batch. How it works: `docs/design.md`, "Releasing Worca".

## A ticket the owner must approve

The project manager marks such a ticket with `owner_yes` in `ticket_ready` (a setting of the call, not words in the note). The ticket gets the
label `needs:owner` (shown on the ticket, and as "needs the owner's yes" in the portal's queue and on the board cards). After QA approves it, nothing lands:
it gets `agent:owner`, and one comment on the ticket (`<!-- agent-owner-ask -->`: what changes, a link, how to answer) and one message in
the project's chat room tell the owner. The owner's first word after that decides (`owner_step` in `agents/dispatch`): a line `NAME#NUM go`,
on the ticket or in chat through `owner_word`, lands it; any other word goes back to the engineer as a change asked for (`agent:changes`).
A comment from anyone else counts for nothing. A ticket that is not marked lands as before.

A page the owner can judge live is not marked: it lands first, and the next ticket changes it. There is no preview.

QA blocks (CHANGES) only for behaviour that misses the ticket's acceptance, a missing or failing test for it, a security problem, or
broken existing behaviour. Everything else is a note; on approval QA opens one follow-up ticket for the notes. The bar is
`roles/qa.md`.

## Known gap

Engineers and QA run tests only where projects.json `test_box` is on for the project (the test box, docs/design.md). Where it is
off they only read code, changes reach main untested where QA lands them, and IT runs the suites after each landing and before
anything is deployed.
