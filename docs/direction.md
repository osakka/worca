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
- Memory per identity: each member reads and writes its own memory through MCP (`memory_read`, `memory_write`), kept by Worca
  across jobs and never hidden from the owner: **built** 2026-12-15, live with the release after it. The approved notes file every job
  reads stays. PRODUCT.md's "no private memory" line is replaced by this.
- Every member sees its own place through MCP (`org_view`): role, personality, job description, managers up to the owner, its
  reports, its team, its products and rooms, and the tools it holds: **built** 2026-12-15.
- Members own their profile, role notes and memory, and change them themselves, effective at once. Guard rails come when a real
  need shows up, not in advance ("be generous", 2026-12-09).

## 3. Tools: everything is an MCP tool, granted per identity

- Every capability a member has is an MCP tool. Which tools an identity holds is configuration: the organisation-wide default
  (`may`), plus its role's, plus its own. Giving or taking a tool is a one-line change, never code (2026-12-15).
- Worca's own server holds Worca's things: tickets, milestones, the organisation (`org_view`), memory, the wiki, labels, and IT's
  grants. Chat, files, git and the vault are separate MCP servers, each granted per identity the same way (2026-12-15, the owner:
  "stop mixing Worca MCP access with the other tools"). The advisor (`ask`, a second opinion from a stronger model) runs beside
  every job. All **built** 2026-12-15 (agents/mcp-tools.md lists them), live with the release after it:
  - chat: read the room and speak in it, from every job (`room_read`, `room_say`).
  - the wiki: read and write (`wiki_read`, `wiki_write`), the forge's wiki beside the code.
  - a product's documents: read (`search`, `document_read`) **live**; write (`document_write`, a Markdown document of the member's own
    products, as a commit by the member on the default branch, granted through `may`, never code): **built** #438.
  - the vault: own secrets and a team vault per product (`secret_list`, `secret_get`, `secret_put`), filled by IT from Vaultwarden.
  - file management: an own folder and one per team (`file_list`, `file_read`, `file_write`, `file_delete`).
  - git: read only, history, a commit's diff, branches, files (`git_log`, `git_show`, `git_branches`, `git_file`), granted to every
    member in the organisation file's default `may` and checked by `org/check` (#441); changes go in through a ticket and land after
    QA. More than read (`document_commit`, `release_tag`, a diff of two refs): **ticket** #441, waiting for the architect's note.
  - labels: `serial`, `needs:owner`, `release:now` (`ticket_label`), for managers and IT.
- IT grants and revokes any tool per identity through MCP (`tool_grant`, `tool_revoke`, `tool_grants`), effective at the member's
  next call. Never by a tool: the job machinery, the platform's tools, the grant tools, or one's own tools (2026-12-15).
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
- **A page per project and a page per team** (2026-12-16, owner: "a projects page and a teams page ... a project per page, or a team per page ... graphs, what's worked on, team utilisation, hours worked, throughput ... milestones in progress and lined up, click a milestone and see its stories and who works on them ... one source of truth, no parallels"). `/projects` lists every project; `/projects/NAME` shows one: the tally, milestones (in progress, next, lined up, done) each opening to its stories and who holds them, pace charts, and what moves now. `/teams/NAME` shows one team: its people with what each works on, their engine and model, utilisation and hours, and the team's pace. Every number comes from one source: the forge for tickets and milestones, the metrics catalogue (`agents/metrics.json`) for the charts, the same queries Grafana's boards use; no second copy (the Grafana "Projects" and "People and teams" boards, #471 and #472, are the same entries). Sketches: `docs/sketches/projects.html`, `project.html`, `team.html`; the brief, section 2b. **Round 7 (2026-12-17, the owner: "Build it today, easy design: a single layer that remains updated, and that is where you query, and everything else does"): one read model, the dispatcher's snapshot, served by site-tools (`snapshot_get`); the portal makes every page from it ahead and never on a request (built; docs/design.md, "One read model").** **Round 5 (2026-12-17, the owner: "I don't know how to see what's happening now effectively"): the home page is Now (waiting on you, working now, just happened, stuck, health), and people's MCP clients read the portal at `/mcp` with a token from `/mcp/token` (built).** **Round 4 (2026-12-17, the owner: "more intuitive ... present the data per project, member, model, engine based on drop downs as nicer, easily readable graphs"): Insights (`/insights`) and one chart for every page, own small scripts allowed (built).** **Status: built 2026-12-17 on the owner's word "fix the worca portal now, no tickets" (`/projects`, `/projects/NAME`, `/teams/NAME`); live once released, and the hours and utilisation need the portal's config to name the metrics store (`metrics.url`).**

## 6b. Staffing: one person, one job (2026-12-18)

- **One person does one thing at a time, like a real employee; when people are overloaded, the organisation hires** (the owner,
  2026-12-18, "switch on now for all"). A member holds at most one job at a time (work, review, plan or decide); chat does not
  count, so anyone can answer while working. The rule is enforced in one place, where jobs are handed out; waiting work shows as
  waiting for that person. The pool of runners stays (it costs nothing idle); a person's capacity is one job.
- This replaces "no new staff" (2026-12-13), "every free runner gets work, 50 in the flow" (2026-12-11) and "never throttle by
  default" (2026-12-15). Hiring is how a product goes faster: a project manager proposes a hire with the numbers, the owner approves.
- Hired on the same day: a second Worca QA (portal and UI; Nadia keeps the agents' code), on OpenRouter like all QA, and the IT
  department (Astrid, QA for IT's site changes). **Status: the one-job rule is live in the code (site-tools `job_next`, `projects.json "one_job_per_member"`, default true; docs/design.md,
  "How runners are shared"), on from the release that carries it; the hires wait for the owner's chat step.**

## 6c. Stabilise first (the owner, 2026-12-19: "Yes")

Before milestones A-E go on, one milestone S, approved: **S - Stable.** Its exits, all seen live and holding for 24 hours:
- The IT terminal session is for outages only; every feature goes through Worca's own teams and QA, never straight to main.
- Alarms fire (to IT and the owner's room) on: no landing for 4 hours while work is ready, every review "changes" for an hour, a missed nightly backup, memory kills in a container.
- Worca's agents suite is green on main (no baseline failures for reviewers to discount).
- Odin (IT) makes one real site change end to end: ticket, QA, land, apply.
- One nightly backup runs by itself and is proven by its snapshot.
Worca keeps its multi-box test pool until the owner decides otherwise with this data: even with 6 boxes its tests found every box busy 1,045 times in 7 days.
**Status: approved, in progress.**

## 7. Milestones, in order (the owner, 2026-12-17: "clear milestones")

Built directly, shipped as soon as tested; each is done only when its exit is seen working live. One at a time, in this order.

| # | Milestone | Exit (seen live) | Status |
|---|---|---|---|
| A | **Boards that read well**: every Worca board in Grafana redesigned in the catalogue generator (trends as time series, rankings as short tables, one headline row, a strict grid, one colour per engine), checked by a layout and empty-panel checker | every Worca board shows data on every panel, no walls of bars, aligned | built, not yet live |
| B | **Odin's hands, the terminal retired**: the platform tools connect (the gateway takes Basic, not Bearer), read-only logs and metrics tools, a maintainer runner, the site repository registered as IT's workspace, Odin granted his tools | Odin, from his own chat and an apply job, reads the platform, searches logs and metrics, and applies one landed site change; the owner closes the terminal | building |
| C | **Edits cannot break the site**: the runner boxes read the organisation live (no copy baked in at deploy, which caused the restart loop of 2026-12-17), and the projects settings change without rebuilding site-tools | an organisation change and a projects setting change go live with no deploy and no restart loop | not built |
| D | **One place to change everything (WYSIWYG)**: one write door in site-tools (MCP tools, owner-only, each save one forge commit under the owner's name, checked by the running release's org/check), used by portal forms, the people's MCP and Odin. In this order: edit a person (role, model, effort, products, personality); tick each person's tools (#108); add and remove a person (the form starts the forge account, chat identity and secrets, Odin completes them); edit, add and remove a project (labels, room, backlog, test pool); escalation chains (reports_to) | the owner does each of these from the portal, with history and undo, and nothing else is needed | not built (was milestone 6: #11, #26, #83, #108) |
| E | **Workflows**: a design that turns how a ticket flows (routing, owner reasons, review rounds, landing rules) from code into settings; until then a read-only page that shows the flow as it runs | the owner sees every workflow on one page, then changes one from it | not built (proposal: docs/workflows.md) |

**2026-12-19, the owner's decisions:**
- **"One milestone yes": Worca runs on its API.** Everything the owner and IT do by file edits, forge labels or the terminal becomes an API call with a matching MCP tool, and the portal uses the same calls. Settings and org changes come first, read live with no roll. It holds C and D above. The owner gave the goal on worca#7 at 14:35, and it is being shaped. Every new ticket action (start, approve, unblock) goes through one gate, so E plugs in without rework.
- **"Yes": E, workflows as data, is the next milestone after it.** E is rules in one ordered table (when: product, repo, role or member, job kind, label, type, result, milestone; then: next step, who, lane, required check), with today's flow as the default rows. It is evaluated by the one gate, checked before use with the last good table kept, and has a named hibr hook for what a table cannot say. It is **not a new language**. Rules choose routes and never grant: permissions stay in the organisation file. API: get, check, dry-run, and "explain this ticket". The portal draws the flow map from it. It extends docs/workflows.md (2026-12-06).
- **Work types, in priority order:** `type:incident`, `security`, `bug`, `release`, `ktlo`, `feature`. The order is in agents/routing.json `work_types`, and a ticket with none counts as a feature. The dispatcher and the runners take work in this order.
- **"Yes": the first workflow rule, lanes.** Incident, security and release go **direct to IT**, who acts with hands and records the work on the ticket. Bug, ktlo and feature go through Worca. The lanes are in agents/routing.json `work_type_lanes`. Until E exists, the dispatcher tells IT in #it once, the moment a direct-lane ticket appears.

## Keeping this file true

- A new decision of the owner's is added here the same day, quoted and dated, with its ticket.
- When a ticket that delivers a direction lands and is seen live, its status here changes in the same change.
- A document that disagrees with this file is fixed to match it.
