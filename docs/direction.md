# The owner's direction

This is the one place where the owner's direction for Worca is written down. Every member reads it before PRODUCT.md, and the
managers plan towards it. Where another document disagrees, this one holds, and the other is a bug to fix. Each direction says
what the owner decided, when, and how far it is built (the ticket). The owner corrects this file; anyone else changes it only
to record a new decision of the owner's, quoted, with the date.

Status words: **live** (works today, seen working), **built** (on main, not yet proven live), **ticket** (ordered, not built),
**not built** (no ticket yet).

## 1. Worca is how the organisation works: no terminal

- The owner works only through Worca: chat first, tickets for work items, the portal to see. "I want to deprecate the use of the
  terminal today, and only through worca" (2026-12-14). A maintainer's terminal session is break-glass only, for when Worca itself
  is down, and leaves a visible ticket or room note for every action.
  - IT's questions are answered by the maintainer member in Worca, not at a terminal: **ticket** #321.
  - The maintainer reads and changes the platform through Worca, inside limits it cannot change: **ticket** #261, #39 (wait for an
    HTTP Basic option in the shared MCP client).
  - The assistant (Mira) walks the owner through everything that waits on them, one item at a time, and records each answer:
    **ticket** #427.
- Nothing manual or static. A landing rolls itself out (the package and health-gated rolls): **live**. One source of truth, no
  parallel copies.

## 2. Identities

Every member is an identity of its own: a name, a role, a **personality**, a **job description**, skills, and a **memory**. All of
it is reachable through MCP, and all of it is configurable in the organisation file (2026-12-05, restated 2026-12-15).

- Personality and job description: **live** (the organisation file).
- Memory per identity: in part. Each member has a notes file, approved by the owner, that every job of theirs reads: **live**. The
  member reading and writing its own memory through MCP, visible to the owner: **ticket** #436. PRODUCT.md's "no private memory" line was
  written against this direction and is replaced by it: a member's memory is its own, kept by Worca, reachable through MCP, and
  never hidden from the owner.
- Members own their profile, role notes and memory, and change them themselves, effective at once. Guard rails come when a real
  need shows up, not in advance ("be generous", 2026-12-09).

## 3. Tools: everything is an MCP tool, granted per identity

- Every capability a member has is an MCP tool. Which tools an identity holds is configuration: the organisation-wide default
  (`may`), plus its role's, plus its own. Giving or taking a tool is a one-line change, never code (2026-12-15).
- The tools the owner named, and their state:
  - chat (speak in rooms, read the room): **live** for chat jobs only. For every job: **ticket** #437.
  - Worca: tickets, milestones, search, documents: **live**.
  - the wiki: read and search **live**. Write: **ticket** #438.
  - the vault (a team vault per team; the owner sees all of them; no member holds a long-lived key): **ticket** #439.
  - file management: **ticket** #440.
  - git: read (`repo_view`) **live**. More than read: **ticket** #441.
- Guardrails, not leashes. Members decide inside their role. Limits only for what is irreversible or outward: publishing,
  deploying, secrets, money, the owner's held settings, and anything outside the member's products (2026-12-13).

## 4. How people talk

- All staff talk only in chat (Matrix) or on tickets, without exception. Chat is the primary channel; a ticket carries the work
  item and its decisions. There are no hidden channels, so the owner sees them talk to one another (2026-12-13).
- The product's room carries the context: what was said there is what a member knows about the conversation. Chat first, and
  agents discuss in their project room: **ticket** #251.
- "Told" means a message in a room or on a ticket that anyone can read.

## 4b. Context

Context is important (2026-12-15). A member acts on everything that was said, not on a fragment of it.
- A chat job goes on in one session per member and room, so the room carries the conversation: **live**.
- Every work, review, plan and decide job starts with the whole ticket (every comment, not only the last review), the product's
  room, and the member's memory: **ticket** #444. Today a rework job reads only the last review, so later answers are lost.

## 4c. Escalation

Escalations move up the management chain (2026-12-15). A question goes to the member's manager. What the manager cannot decide goes
one level up, to whom they report, and only the owner's things reach the owner (access outside the site, money, publishing,
irreversible acts): **live** (docs/delegation.md, `agents/routing.json`). A manager never answers "go on" to stop a loop: they
park the ticket on what it waits for, or close it as done: **ticket** #426.

## 5. How work runs

- The owner gives each product its **goal** (a `goal:` line on its backlog ticket or in its room) and approves its milestone set
  once. The product manager, architect and project manager shape it. The project managers do the per-ticket work: ready marks,
  engineers' questions. The owner is asked only for access, money, publishing outside the site, or what a manager passes up
  (2026-12-11, 2026-12-15).
- **The owner gets involved only in two cases: an escalation, and approving a milestone** (2026-12-15). A milestone is built by the
  project manager, who chooses from the stories the product manager prepared and the architect made ready for the team. Engineers add
  tickets to a milestone when they find something out while working a story.
- **Consistent delivery is the managers' to work out** (2026-12-15). The owner gives loose guardrails. The managers discuss and agree
  their way of delivering in the Project Managers room and write it here. If deliveries do not improve, the owner becomes
  prescriptive and takes freedoms away. **Asked** in the Project Managers room, 2026-12-15.
- One approved milestone per product at a time, delivered to the end. Keep it simple, build iteratively. No new staff: about
  twelve single-task engineers (2026-12-13).
- Teams work in parallel: stories of one product run beside each other, up to `per_project`. Only a story tagged `serial` runs
  alone (2026-12-15): **built** #434.
- Products first. Worca works on itself only for an outage, an owner decision or a measured product stall, and releases in batches.
  The daily number is product tickets closed (2026-12-14).
- A stuck ticket is unstuck by fixing the system, never by hand (2026-12-14).
- A change whose tests were not run never lands and never reaches the owner: it goes back for a test run (2026-12-15): **ticket**
  #428.
- A manager can say "this waits for #N" and "done: close it", and nothing loops (2026-12-15): **ticket** #426.

## 6. What the owner sees

- Silence unless something is down. No per-event updates, no chores, no "please run" (2026-12-13).
- Worca is the staff portal: the owner sees the organisation, its products and their state there.
- Nothing is called working until it is seen working live.

## Keeping this file true

- A new decision of the owner's is added here the same day, quoted and dated, with its ticket.
- When a ticket that delivers a direction lands and is seen live, its status here changes in the same change.
- A document that disagrees with this file is fixed to match it.
