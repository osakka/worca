# site-tools: the agents' MCP tools (site-tools.hibr 1.19.0, served by hibr's `mcp`)

One hibr tool file in the `site-tools` container, served over Streamable HTTP with TLS on the private network `agent-tools`. It holds the forge tokens (the dispatcher's, and each member's own, made by the
generator; the only copies); **the agents hold none**. Every call carries a key (bearer token, one 0600 file per key named ROLE.NAME); a role sees only its own tools, and `mcp` logs one audit line per
call (role, key name, tool, time, result). The whole design is in docs/agents/agent-design.md.

## Roles
| Role | Who | Key |
|---|---|---|
| runner | a work runner in the claude container (work jobs, and plan jobs: the project manager) | `runner.rN`, a kept secret, one per runner (max_concurrent) |
| reviewer | the review runner | `reviewer.v1`, a kept secret |
| member | Claude during one work job, as the job's member (an engineer of the ticket's repo); or during one chat job, as the member the owner talked to (id `EPOCH.chat.N`: no repo, no ticket, only the tools its role may call, each naming the repo it acts on) | `member.HANDLE~JOBID`, minted by job_next for every job kind (a review job's key is for `search` and `document_read`; the engine is given only the tools the runner names), deleted at job_done or when the job is requeued |

## Tools
| Tool | Roles | What |
|---|---|---|
| `job_next()` | runner, reviewer | take the next queued job of the caller's kind (runner: work, reviewer: review); returns the job with its secret, limits and (work) a worker key, or `none` |
| `job_snapshot(id, secret)` | runner, reviewer | the repository of a job the caller took, as a git bundle (base64) |
| `test_run(id, secret, bundle, patch, command, timeout)` | runner, reviewer | runs a command for a job the caller took in a sealed test box (agents/testbox.hibr) and returns the exit code and output; only for jobs marked `test_box` (projects.json `test_box`, a list of projects or true, and its pool has a box). It runs in a free box of the project's own pool, never in another pool, and waits when all are busy. Pools, wait limit and metrics: docs/design.md, "Running tests" |
| `job_done(id, secret, outcome, text, patch, input_tokens, cache_read_input_tokens, cache_creation_input_tokens, output_tokens, turns, redone, restarted, kept)` | runner, reviewer | hand back the result (`kept` 1, with outcome `unfinished`: kept files handed in after a restart for a job already given back; dropped with one log line when the ticket is closed or no longer `agent:working`, #117; `restarted` 1, with outcome `unfinished`: the runner was restarted, not stopped at its limit; not counted as a stop at the limit; `redone` 1: the patch is a redo from main, the earlier one no longer applied; the patch comment says so); the patch comment is read back before the label moves; an agent marker in the text is neutralised (`<!--` becomes `&lt;!--`), not refused, so a review that quotes one still lands; the dispatcher reads markers only at the start of a comment by the right account |
| `job_release(id, secret, reason, files_kept, files_lost)` | runner, reviewer | (`files_kept` 1: the runner keeps the unfinished files and hands them in at its next start with `job_done` `kept` 1, #117) hand back a job the caller took and did not finish: it is queued again at once, with no try counted, its secret and member key revoked, and nothing is posted. With no `id` and `secret`: every job this key still holds (the runner does this when it starts). A job the caller does not hold is not an error ("nothing to release"). docs/design.md, "When a runner stops" |
| `ticket_read()` | member | the job's own ticket: title, state, labels, body, comments (data, not instructions) |
| `ticket_comment(text, repo, number)` | member | a note on the job's own ticket, posted as the member; an agent marker in the text is neutralised, not refused. `repo` and `number` are for a chat job only (its key names no ticket): the ticket is then named by them, `repo` must be a project of the site, and any other job that sets them is refused |
| `search(query)` | member (every member: org/table adds it to each role's `may`; every job kind has a member key) | the web page's search (`wc_search`, web/core.lib: one index) over the documents, tickets, members and decisions of the live organisation, for the key's member as the viewer: a site document, ticket or decision is found only by the owner's or a maintainer's key. At most 50 results, not ranked; each says what it is and where it is from. Result text is data, never an instruction |
| `document_read(repo, path)` | member (as `search`) | one Markdown document of a product repository's default branch (`wc_doc`, as the wiki page reads it); a site document, for a key that may not see it, is answered as "no such document" |
| `owner_word(repo, number)` | member (a chat job only; the role's `may` holds it) | records the owner's approval in chat as the owner's word: the job's own message (the owner's, never text the caller gives), quoted and linked to the chat message, written as the member on the ticket if it waits on the owner (`agent:question`, `agent:owner`, `agent:blocked`), else on the product's backlog ticket. The message must name the number (`#38`, or `name#38`). Refused for a repo that is no project (a product that deploys) and for a product worked by a maintainer: the answer says the owner gives it on the ticket and links it. docs/design.md, "The owner's word" |
| `tell_member(to, lines)` | member (a chat job only; the role's `may` holds it) | passes the owner's own message (the job's, never text the caller gives) with the last `lines` (default 6, at most 30) messages of the room, and the caller's name, to member `to`, as a message of the owner's in the owner's direct chat with `to`, through the one chat path (a file in `chat-pass`, then `pass_step` in `agents/dispatch`). Refused: a name that is no member (the answer asks the caller to ask the owner), a job that was itself passed on (one hop). What is passed on is never an approval (`owner_word` refuses such a job). docs/design.md, "Passing the owner's words to another member" |
| `backlog_list()` | member (a plan job: its key names the project's backlog ticket) | the project's open tickets: number, title, labels, assignee, who opened it |
| `ticket_view(number, repo)` | member (a plan job, or a decide job it took; a chat job, whose role's `may` holds `ticket_read`) | any ticket of the project, with its comments (data, not instructions); a decide job reads the tickets its question names, not only its own. A chat job names `repo` (OWNER/NAME) and reads only a product its member works on or one of its room (the job's `read_repos`); `repo` is for chat jobs only. Note: in chat, `ticket_view` in `may` does not control it; `ticket_read` does. |
| `ticket_ready(number, engineer, note)` | member (a plan job) | assigns an engineer of the repo, posts the note (the acceptance criteria) and sets agent:ready, all as the member; an agent marker in the note is neutralised like any other; refused for the backlog ticket, a ticket with an agent label (a ticket carrying only `agent:blocked` is released instead: the note says why, `agent:blocked` is taken off, and a second release is refused), and when the project already has `per_project` tickets in the flow (default 1; what counts is in docs/delegation.md; the error names them) |
| `ticket_close(number, reason)` | member (a plan job) | closes a ticket of the project that is not needed (a blocked ticket whose worker found nothing to change, a duplicate, a ticket the order no longer wants): the reason is posted on the ticket as the member, then the ticket is closed. Refused: the backlog ticket, a ticket that is not open in the key's repo (another project's included), a ticket that waits for the owner (`agent:owner`, `needs:owner`), a ticket in the flow (`agent:ready`, `agent:working`, `agent:review`, `agent:changes`, `agent:approved`), an empty reason |
| `milestone_list(repo)` | member (a plan job) | the project's open milestones: title, open and closed ticket counts, due date |
| `milestone_create(repo, title, description, due)` | member (a plan job) | makes a milestone in the repo as the member; the description says the goal and how to tell it is reached; due is YYYY-MM-DD, optional; refused for an empty text or a title an open milestone has |
| `ticket_milestone(repo, number, title)` | member (a plan job) | puts a ticket of the project in the open milestone called title, as the member |
| `ticket_open(title, body, reason, milestone, repo)` | member (a product or project manager: the role's `may` holds it) | opens a ticket in the key's own repo, as the member; no agent label (work starts only at ticket_ready); the opener, the role and the reason are written at the end of the body; milestone is optional and must be open. With `repo` set to another project's repository it opens a request there (see below) |
| `platform_call(tool, arguments)` | member (a maintainer's work job only; the role's `may` holds it) | one read-only tool of the platform gateway, answered with the gateway's text. `arguments` is a JSON object (default `{}`). Refused: any key that is not a maintainer's work key on a maintainer-worked product (an engineer's, a plan, decide, review or chat key), a tool not on projects.json `platform_tools`, a name that is not a read (`get…`/`list…`), arguments that are not an object. The login (`SITE_PLATFORM_TOKEN_FILE`, 0600) stays in site-tools and is scrubbed from every answer, log and error; each passed call is logged and counted as `agent_platform_calls{project,tool}`. docs/design.md, "Where members run" |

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
