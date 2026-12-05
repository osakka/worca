# WORCA build plan

What to build, in what order, and how each step is proven before any site uses it. This covers the product only; a site's move onto
WORCA is that site's own plan. Every step lands only with `tests/run` passing, and every new rule gets a stand-in that enforces it and a
mutation that proves the test catches its loss.

## Decide first (the plan does not guess these)
1. **What starts a non-engineer.** Today only two jobs exist: work (engineer) and review. One table is needed:
   | event on the forge or in chat | role started | job |
   |---|---|---|
   | owner's message in a room | assistant / PM | write or update tickets |
   | new ticket in a product | PM | add acceptance criteria |
   | ticket gets criteria | delivery manager | order, mark ready, assign, or split |
   | design question on a ticket | architect | answer on the ticket |
   | change submitted | QA | check against criteria |
   Plus: who receives a member's `QUESTION:` and a blocked ticket (the delivery manager, then the owner), and a cap on jobs per ticket
   so members answering members cannot loop.
2. **The forge credential.** Creating accounts and teams needs more than a member's token. Who holds it, and whether an admin token
   can act as another user (if it can, its holder could set "ready" as the owner). Members' own tokens are held by the MCP server only.
3. **Who enforces repository access.** If the dispatcher lands every change, engineers never need write to code; then forge teams carry
   only review and issue rights. One of the two enforces it, not both.
4. **Who may change the organisation file.** The site repository can have several writers; the generator must know a change is the
   owner's (e.g. only commits by the owner, or a signed commit).
5. **After landing.** What a product's main branch triggers (builds, image rolls). Anything that reaches running systems without the
   owner needs a release gate.

## Probe the real forge first
On a test repository: can a directory user log in to the forge; who can be an assignee; is time tracking on; does the issue timeline
name who assigned and who labelled; can a team grant issue rights without code write. Then `stand-in-forge` refuses the same things.

## Steps (each proven before the next)
| # | step | proven by |
|---|---|---|
| 1 | **Move today's parts here, unchanged**: dispatcher, runner, jobs library, MCP server, chat listen/say, matrix library, stand-ins and both test suites (64 cases). Copied fresh (the history they came from is private), every file checked for site details. | all 64 cases pass here; a site runs from a pinned WORCA version with the same results |
| 2 | **Organisation file format and checker** (products, roles, members; one role each; tools named exist; no member QA's its own) | checker tests: every rule has a failing example |
| 3 | **Generator**: file -> directory users, forge accounts and teams, chat accounts and room members, MCP keys, the dispatcher's config | against the stand-ins; then a test organisation with one member per role on a test repository |
| 4 | **Members as themselves**: each member's own MCP key, its role's tool list enforced by the server, forge and chat acts under its name | stand-in forge and chat record the acting user; a tool outside the role is refused |
| 5 | **New job kinds** from the table above, with the per-ticket cap | each event starts the right role; the cap stops a loop |
| 6 | **New MCP tools**: ticket_create, ticket_label, ticket_assign, time_add, room_read, say, reply, patch_submit | each against the stand-ins, each refused for a role without it |
| 7 | **Manifesto and role files** | each role's test job reads them and follows them on the stand-ins |
| 8 | **Controls**: one pause switch for everything and one per member, in the file; a cap on concurrent jobs per member; member labels on metrics | pause stops new jobs at once; caps hold under load |
| 9 | **A second engine** (only when a member uses one) | the runner's engine contract (today's stand-in model) passes for it |

## Not in this plan
A web page, a tracker, project boards, private memory for members.
