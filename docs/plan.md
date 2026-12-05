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
   | ticket with criteria | delivery manager | order, mark ready and assign, or split |
   | "how" question on a ticket | architect | answer on the ticket |
   | ready, assigned ticket | engineer | build it |
   | change submitted | QA | check it against the criteria |
   An engineer's question goes to the delivery manager, who passes it to the owner only if it needs the owner. At most 20 jobs per
   ticket; then the ticket is blocked and goes to the owner.
2. **No forge admin token anywhere** (an admin token can act as any user, the owner included). Members' forge accounts are created by
   the forge on first directory login; each member then makes its own token, held only by the MCP server. Teams are managed with an
   organisation-owner token, which cannot act as another user.
3. **The dispatcher alone controls code**: it is the only one that lands a change, after QA passes. Forge teams give members read
   and issue rights, never push to code.
4. **The organisation file changes only with the owner's approval of that exact change**: the generator applies a change only after
   the owner approves its exact content (by hash) in the approvals room. So the approvals room is built before the generator applies
   anything live.
5. **Landing on main never deploys.** A release is a separate step, the owner's or a role he names. Every automatic path from a
   product's main to running systems gets a gate.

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
| 4 | **Members as themselves**: a key per job naming the member and its ticket (never a long-lived member key), its role's tool list enforced by the server, forge acts under its name with its own token; the table (org/table) the server and dispatcher read. Chat under its name comes with the chat tools (step 6) | stand-in forge and chat record the acting user; a tool outside the role is refused |
| 5 | **New job kinds** from the table above, with the per-ticket cap | each event starts the right role; the cap stops a loop |
| 6 | **New MCP tools**: ticket_create, ticket_label, ticket_assign, time_add, room_read, say, reply, patch_submit | each against the stand-ins, each refused for a role without it |
| 7 | **Manifesto and role files**, and **talks with the owner**: a private room per member, rooms of a few, one room for all; a member drafts what it takes from a talk as a change to its entry or its role's handbook, for the owner to approve | each role's test job reads them and follows them on the stand-ins |
| 8 | **Controls**: one pause switch for everything and one per member, in the file; a cap on concurrent jobs per member; member labels on metrics | pause stops new jobs at once; caps hold under load |
| 9 | **A second engine** (only when a member uses one) | the runner's engine contract (today's stand-in model) passes for it |

## Not in this plan
A web page, a tracker, project boards, private memory for members.
