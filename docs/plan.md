# Worca build plan

What to build, in what order, and how each step is proven before any site uses it. This covers the product only; a site's move onto
Worca is that site's own plan. Every step lands only with `tests/run` passing, and every new rule gets a stand-in that enforces it and a
mutation that proves the test catches its loss.

## Decided (the owner, 2026-12-05)
1. **What starts each role:**
   | event | role started | job |
   |---|---|---|
   | owner's message in a room | assistant, or the product's PM | write or update tickets |
   | new ticket without acceptance criteria | PM | add the criteria |
   | ticket with criteria | project manager | order, mark ready and assign, or split |
   | "how" question on a ticket | architect | answer on the ticket |
   | ready, assigned ticket | engineer | build it |
   | change submitted | QA | check it against the criteria |
   An engineer's question goes to the project manager, who passes it to the owner only if it needs the owner. At most 20 jobs per
   ticket; then the ticket is blocked and goes to the owner.
2. **No forge admin token anywhere** (an admin token can act as any user, the owner included). Members' forge accounts are created by
   the forge on first directory login; each member then makes its own token, held only by the MCP server. Teams are managed with an
   organisation-owner token, which cannot act as another user.
3. **The dispatcher alone controls code**: it is the only one that lands a change, after QA passes. Forge teams give members read
   and issue rights, never push to code.
4. **The organisation file changes only with the owner's approval of that exact change**: the generator applies a change only after
   the owner approves its exact plan (the fingerprint over every action it will take, the table's content included) in the approvals
   room; a plan that changed since, for any reason, is refused. So the approvals room is built before the generator applies
   anything live.
5. **Landing on main never deploys.** A release is a separate step, the owner's or a role he names. Every automatic path from a
   product's main to running systems gets a gate.
6. **Who lands, per project** (2026-12-05): QA's approval lands a change, except on a project marked `owner_lands` (its main publishes
   or deploys): there QA's approval waits for the owner (agent:owner), and only the owner's agent:approved lands it. A project whose
   landing would deploy to running systems is not given to the dispatcher until a release gate exists.
7. **Model and effort per job** (2026-12-05): the member's own setting, else its product's, else its role's default. All three live in
   the organisation file.
8. **One source of truth** (2026-12-05): every fact has one owner. The organisation file (in git) is the only place a person writes;
   the generator is the only writer of everything derived from it; a "nothing to do" plan means the running systems match, not a copy.
9. **100% API, full MCP, git as the backend** (2026-12-05): every action (see, propose, approve, apply, pause) is an API call and
   nothing else; the MCP server exposes all of it (each caller only what it may do; staff never the controls); a web UI for the owner
   is a third face on the same API. Git holds all configuration, every approved change a commit naming the approval; the forge holds
   all work; live queues are read, never stored twice. No hand-run command remains.

## Probe the real forge first
On a test repository: can a directory user log in to the forge; who can be an assignee; is time tracking on; does the issue timeline
name who assigned and who labelled; can a team grant issue rights without code write. Then `stand-in-forge` refuses the same things.

## Steps (each proven before the next)
| # | step | proven by |
|---|---|---|
| 1 DONE 2026-12-05 | **Move today's parts here, unchanged**: dispatcher, runner, jobs library, MCP server, chat listen/say, matrix library, stand-ins and both test suites (64 cases). Copied fresh (the history they came from is private), every file checked for site details. | all 64 cases pass here; a site runs from a pinned Worca version with the same results |
| 2 DONE 2026-12-05 | **Organisation file format and checker** (products, roles, members; one role each; tools named exist; no member QA's its own) | checker tests: every rule has a failing example |
| 2b BUILT 2026-12-05 (live room waits for the owner) | **Approvals room**: owner-only, single-use replies to a proposal's id; the generator's change proposals go through it | a reply from anyone else, a reused reply, or a changed proposal is refused |
| 3 DONE 2026-12-05 (the dispatcher's config moves to step 4) | **Generator**: file -> directory users, forge accounts and teams, chat accounts and room members | against the stand-ins (apply, a run failing half way, a second plan empty); then the owner's whole organisation on its first site, checked after: rights read back, a member cannot push, groups and rooms as planned |
| 4 DONE 2026-12-05 | **Members as themselves**: a key per job naming the member and its ticket (never a long-lived member key), its role's tool list enforced by the server, forge acts under its name with its own token; the table (org/table) the server and dispatcher read. Then owner_lands (decision 6) | stand-in forge and chat record the acting user; a tool outside the role is refused; on the first site, one ticket built, reviewed and landed under the members' names |
| 5 | **One source of truth**: the dispatcher's project list (repo, room, owner_lands), the forge labels and the dispatcher's write access are derived from the organisation file by the generator (products gain the fields they need); the dispatcher is declared in the site config once; the plan reads the running server's table and version back and counts a difference as work | a product added to the file is everywhere after one apply, with nothing written by hand; a server running an older table shows up in the next plan |
| 6 | **Worca as a product**: an ADR per decision (docs/adr), numbered releases with a changelog, a package in the hibr catalogue, sites install a release (never a checkout), a roadmap, contributor rules, a site guide | a site moves from one release to the next by its version alone; every decision above has its ADR |
| 7 | **Management API, MCP and web UI** (one core; hibr): see members, roles, models, queues, jobs, landings, cost; propose a change to the organisation file (shown as its exact difference and hash); approve (the same record as the approvals room); pause and resume. No store of its own: the file in git is the truth, queues and jobs are read live; the generator stays the only writer. Staff never reach it | every face goes through the same checks; a change applies only after the owner's approval of its hash; a member's key is refused everywhere in it |
| 8 PART BUILT 2026-12-06 (the project manager: a plan job on edges, backlog_list, ticket_view, ticket_ready, ticket_close; per-project opt-in in the site's projects.json "pm"; splitting, criteria jobs and the architect's answer still to come) | **Organised work**: the product manager and the project manager keep each product's backlog on one standing backlog ticket, order it, split what is too big, and the project manager marks the next ticket ready and assigns an engineer; new job kinds (criteria, backlog round, architect's answer, an engineer's question through the project manager), at most 20 jobs per ticket; the tools they need (ticket_create, ticket_label, ticket_assign); model and effort per job (decision 7); one pause switch for all new work | each event starts the right role on the stand-ins; the cap stops a loop; pause stops new jobs at once; a job runs with the model and effort the file gives it |
| 9 | **Talks with the owner and the chat tools**: room_read, say, reply; a private room per member, rooms of a few, one room for all; a member drafts what it takes from a talk as a change to its entry or its role's handbook, for the owner to approve; the WOW and role files | each role's test job reads them and follows them on the stand-ins |
| 10 | **More controls**: a pause per member, a cap on concurrent jobs per member, member labels on metrics, time_add, patch_submit | caps hold under load |
| 11 | **A second engine** (only when a member uses one) | the runner's engine contract (today's stand-in model) passes for it |

## Not in this plan
A tracker or project boards of its own (the forge is the tracker), private memory for members.
