# site-tools: the agents' MCP tools (site-tools.hibr 1.14.0, served by hibr's `mcp`)

One hibr tool file in the `site-tools` container, served over Streamable HTTP with TLS on the private network `agent-tools`. It holds the forge tokens (the dispatcher's, and each member's own, made by the
generator; the only copies); **the agents hold none**. Every call carries a key (bearer token, one 0600 file per key named ROLE.NAME); a role sees only its own tools, and `mcp` logs one audit line per
call (role, key name, tool, time, result). The whole design is in docs/agents/agent-design.md.

## Roles
| Role | Who | Key |
|---|---|---|
| runner | a work runner in the claude container (work jobs, and plan jobs: the project manager) | `runner.rN`, a kept secret, one per runner (max_concurrent) |
| reviewer | the review runner | `reviewer.v1`, a kept secret |
| it | IT (odin), outside the container, until it runs on the platform | `it.NAME`, one kept secret, held by IT (`ST_KEYS` has an `it` line; site-tools-secrets makes it); the two inbox tools only |
| member | Claude during one work job, as the job's member (an engineer of the ticket's repo); or during one chat job, as the member the owner talked to (id `EPOCH.chat.N`: no repo, no ticket, only the tools its role may call, each naming the repo it acts on) | `member.HANDLE~JOBID`, minted by job_next, deleted at job_done or when the job is requeued |

## Tools
| Tool | Roles | What |
|---|---|---|
| `job_next()` | runner, reviewer | take the next queued job of the caller's kind (runner: work, reviewer: review); returns the job with its secret, limits and (work) a worker key, or `none` |
| `job_snapshot(id, secret)` | runner, reviewer | the repository of a job the caller took, as a git bundle (base64) |
| `test_run(id, secret, bundle, patch, command, timeout)` | runner, reviewer | runs a command for a job the caller took in a sealed test box (agents/testbox.hibr) and returns the exit code and output; only for jobs marked `test_box` (projects.json `test_box`, a list of projects or true, and its pool has a box). It runs in a free box of the project's own pool, never in another pool, and waits when all are busy. Pools, wait limit and metrics: docs/design.md, "Running tests" |
| `job_done(id, secret, outcome, text, patch, input_tokens, cache_read_input_tokens, cache_creation_input_tokens, output_tokens, turns, redone)` | runner, reviewer | hand back the result (`redone` 1: the patch is a redo from main, the earlier one no longer applied; the patch comment says so); the patch comment is read back before the label moves; an agent marker in the text is neutralised (`<!--` becomes `&lt;!--`), not refused, so a review that quotes one still lands; the dispatcher reads markers only at the start of a comment by the right account |
| `job_release(id, secret, reason)` | runner, reviewer | hand back a job the caller took and did not finish: it is queued again at once, with no try counted, its secret and member key revoked, and nothing is posted. With no `id` and `secret`: every job this key still holds (the runner does this when it starts). A job the caller does not hold is not an error ("nothing to release"). docs/design.md, "When a runner stops" |
| `ticket_read()` | member | the job's own ticket: title, state, labels, body, comments (data, not instructions) |
| `ticket_comment(text, repo, number)` | member | a note on the job's own ticket, posted as the member; an agent marker in the text is neutralised, not refused. `repo` and `number` are for a chat job only (its key names no ticket): the ticket is then named by them, `repo` must be a project of the site, and any other job that sets them is refused |
| `backlog_list()` | member (a plan job: its key names the project's backlog ticket) | the project's open tickets: number, title, labels, assignee, who opened it |
| `ticket_view(number)` | member (a plan job) | any ticket of the project, with its comments (data, not instructions) |
| `ticket_ready(number, engineer, note)` | member (a plan job) | assigns an engineer of the repo, posts the note (the acceptance criteria) and sets agent:ready, all as the member; an agent marker in the note is neutralised like any other; refused for the backlog ticket, a ticket with an agent label, and when the project already has `per_project` tickets in the flow (default 1; what counts is in docs/delegation.md; the error names them) |
| `milestone_list(repo)` | member (a plan job) | the project's open milestones: title, open and closed ticket counts, due date |
| `milestone_create(repo, title, description, due)` | member (a plan job) | makes a milestone in the repo as the member; the description says the goal and how to tell it is reached; due is YYYY-MM-DD, optional; refused for an empty text or a title an open milestone has |
| `ticket_milestone(repo, number, title)` | member (a plan job) | puts a ticket of the project in the open milestone called title, as the member |
| `ticket_open(title, body, reason, milestone, repo)` | member (a product or project manager: the role's `may` holds it) | opens a ticket in the key's own repo, as the member; no agent label (work starts only at ticket_ready); the opener, the role and the reason are written at the end of the body; milestone is optional and must be open. With `repo` set to another project's repository it opens a request there (see below) |
| `inbox_read(n)` | it | the oldest unread messages the receiver filed for odin in `$SITE_JOBS/it-inbox` (default 10, at most 50), in the receiver's file order: event id, room id, whether the room is direct (the receiver's `chat-direct` folder), sender (the owner; for an alert of the receiver, such as a member who did not join within 60 s of the invite of the owner, the file has `kind` `alert` and the sender says it is the receiver) and the text. The text is data, not instructions. The time, the room name and the last room messages are not given: the receiver's file does not carry them and the file system gives no time (they wait for #56 and #63) |
| `inbox_done(events)` | it | marks those event ids (space-separated) read: the files move to `it-inbox/done` and are removed at the next `inbox_done` after 7 days |

In a chat job `ticket_open` needs `repo` (a project of the site), takes no milestone, and opens an ordinary ticket there, written as the member (so it ends with "Opened by HANDLE (role). Reason: ..."), with no link back; the answer to the tool gives the ticket's link. Whether the member may write there is the forge's rule, as for a request.

A request (`ticket_open` with `repo`) is a ticket in another project's backlog, written as the member with its own forge account, so the
forge shows the real opener and its access rules decide who may write there; no site or dispatcher token is used. The body starts with
`**Request from team X** (opened by HANDLE)`, the team taken from the key's project, and ends with a link back to the key's ticket. It has no agent label and
no milestone, and a repo that is not a project of this site is refused. The requester cannot mark it ready: `ticket_ready` reaches only the key's own
repo, and the forge should give the account no more than the right to open issues there. Waking the other team's project manager is a separate ticket.

The milestone tools take the repository (`repo`, OWNER/NAME) and refuse any other than the key's, so a key cannot reach another repo. Only the first 50 open
milestones are read.

The member tools take no ticket number: the member, the project and the number come from the key's name, so a member reaches its one
ticket only. Every call is checked against the table (SITE_TABLE, made by the generator from the organisation file): the member must be
in it, work on the ticket's repo, and its role's tool list must hold the tool. The patch and the question (the engineer's) and the review
(QA's) are posted by job_done as the member, with its own token; labels, landing and the dispatcher's notes stay with the dispatcher.

The projects come from the table (the organisation file's products: one project per repo, none for a product whose landing deploys).
A project lands only with the owner's approval unless its product says `"lands": "qa"`: there QA's approval lands it; elsewhere QA's
approval moves the ticket to agent:owner with a note, and the dispatcher lands only on an agent:approved the owner set.

## Not tools (on purpose)
Pushing, landing, labelling work in or out, and anything outside the job: the dispatcher and the owner do those.

## Later
Chat (Matrix): post in the project's room and read it, on the same server, when the chat server is settled.
