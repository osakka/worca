# Worca design

An organisation of AI staff, run by one owner. Simple, one source of truth, nothing unused. Scale by adding a person, not a system. The
owner keeps control; inside it, staff act freely.

## Where each fact lives (one place each)
| fact | lives in | owned by |
|---|---|---|
| products, roles, members | the organisation file, in the site's repository | the owner |
| what a product is: mission, vision, non-goals, what each repo does, how a change is checked | `PRODUCT.md` in the product's first repo | the product's PM (mission and vision with the owner) |
| how every member works and talks | `WOW.md` (this repo) | the owner |
| how a role works | `roles/<role>.md` (this repo) | the owner |
| what one member has learned | its notes file, `HANDLE.md` in the site's notes folder | the owner (the member drafts) |
| the work: what, why, status, history | tickets on the forge | the product team |
| how a product is built | the architecture doc in the product repo | the architect |
| login and full name | the directory, generated from the organisation file | generated |

## The organisation file: the owner and three lists, nothing else
Checked by `org/check` before anything is made from it (every rule, with a failing example, in org/tests/run; org/example.json is a
complete small organisation). The example's roles carry the tools the handbooks name, so it passes with the repository's handbooks. No test here reads the site's live
organisation file: it is checked only when a file lands (the landed commit's `org/check`, see "Releasing Worca"; site-tools runs it again when it fetches the file).
A handbook (`roles/ROLE.md`) that puts a tool name between backticks tells its role to use it. The site decides what a role is granted, so when the role's `may` does not hold the tool `org/check` prints a `warning:` line saying the tool is not granted to it, and still passes; a `may` that names a tool Worca's server does not offer is still refused. A prohibition is written
"do not use `tool`" or "never use `tool`", in any letter case, with one space before the backtick: a tool named straight after those words is not counted. Any other way of saying it ("don't use", "do not ever use", two spaces) is refused.
```json
{ "owner": "owner",
  "products": [ { "name": "shell", "repos": ["org/shell", "org/shell-apps"], "room": "#shell", "deploys": false } ],
  "roles":    [ { "name": "engineer", "may": ["ticket_read", "ticket_comment", "patch_submit"], "tier": "product" } ],
  "members":  [ { "handle": "ada", "name": "Ada Lind", "role": "engineer", "reports_to": "tomas", "products": ["shell"],
                  "skills": ["C", "systems"], "personality": "Smallest change that works; writes the test first.", "engine": "claude" } ],
  "engines":  [ { "name": "claude", "adapter": "claude", "start": "claude", "models": [ { "name": "claude-sonnet-5-5", "efforts": ["low", "high"] } ] } ] }   // see "Engines"
```
- `owner` is the directory user whose word starts work and approves; never a member.
- `deploys` marks a product whose landing reaches running systems: it lands only after the owner approves that exact change.
- A product may say `"test_pool"`: its test box pool (see "Running tests").
- A product may say `"release"`: where the dispatcher writes the package recipe for the landings of each batch (see "Releasing Worca").
- A role is one of Worca's roles; its `may` lists tools Worca's MCP server offers. A member's `products` may be `["*"]` (all).
- Every product must have a product manager, an architect, a project manager, a QA and an engineer, or work could not flow in it.
- **Reporting lines.** The project manager is each team's single-threaded lead and people manager. Every member has `reports_to`:
  exactly one handle, or `owner`. A member reports to the one project manager whose products cover all of the member's products; if
  no project manager covers them (including `["*"]` members), they report to `owner`. Project managers report to `owner`. A product
  has one project manager, and no member is named `owner`. org/check refuses anything else; the table carries `reports_to`.
- A member has ONE role; its permissions come from that role and its products. One member may cover several products.
- A role's tier is fixed by the role (assistant, maintainer, or product for every other role).
- A role may have a `title` (the words the owner calls it in chat, "project manager"; plain words, at most 60 characters; without one, the role's name with `-` as a blank)
  and `aliases` (a list of such words, "PM", "IT"). Chat takes them as names of the role's members ("Talking with a member in chat", #94).
- An engineer counts for a product only where it names it; `"*"` makes a helper (a writer) available everywhere.
- Maintainers are not generated: their accounts hold platform permissions (identity, system or config write), which the platform lets
  only the owner change. The generator leaves them alone.
- A personality is one sentence that changes how the member works. The WOW wins over it.
- A member names its `engine` and may also have a `model`, an `effort` and a `job_description` (at most 600 characters). The last three are optional.
  `engine`, `model` and `effort` are read by every job of the member (work, review, plan, decide, chat), from its next job on (see "Engines"); in chat one model is kept per conversation
  (see "One Claude session per member and room"). The text fields
  (personality, job description) are plain text: `org/check` refuses `<`, `>`, `&` and backticks.

## Engines: the engine, model and effort of each member are settings, not code
The organisation file's `engines` list is the only place that says which engines, models and efforts exist; `org/check` holds no list of its own. The list is optional for now
(see "Two steps"): without it, members run Claude and their model and effort are not checked.
```json
"engines": [ { "name": "claude", "adapter": "claude", "start": "claude", "key": "ANTHROPIC_API_KEY",
               "models": [ { "name": "claude-sonnet-5-5", "efforts": ["low", "medium", "high", "xhigh", "max"] } ] } ]
```
- `name` is what a member's `engine` says; `adapter` is the one file `agents/engines/ADAPTER.lib` that runs it; `start` is the program that starts it; `key` is the NAME of the key
  it uses (capital letters, digits, `_`), never the key: `org/check` refuses anything else, so no key is in the file, a job, a prompt or a log. The key itself stays in the engine's
  container. A new model is a new line in `models`: no release.
- A member's `model` must be one of its engine's models, and its `effort` one of that model's efforts (an effort needs a model); `org/check` refuses any other combination.
- `org/table` puts each member's `engine`, `adapter`, `start`, `model` and `effort` in the table; the dispatcher puts them on every job when it queues it (`job_engine`), so a change counts
  from the member's next job once the owner has applied it (they are held settings, see "One live organisation file"). A member that leaves out `model` gets the engine's own default, and the result then carries the model the engine says it ran.
- **One contract.** The runner (agents/runner) never knows which engine runs. It loads the job's adapter, which has two functions (written at the top of agents/engines/claude.lib):
  `engine_argv` makes the command line from the prompt, the MCP servers file (the job's key is in it), the tools the role allows, the turn limit, the system prompt, the session, the model and the
  effort; `engine_read` turns the engine's output into the answer, why it stopped (`end` or `turns`), the model that really ran, and the tokens. The adapters are `claude`, `codex` and `openrouter`;
  the Claude adapter's `CLAUDE_BIN` environment variable still overrides `start` (the container's own path to the program). The variables the runner sets for an adapter (`ENG_*`) are
  declared once, in the runner.
- **A runner serves one engine.** Its deployment sets `RUNNER_ENGINE` (required, no default: a runner without it does not start; read once, at the top of agents/runner), and the runner sends it to
  `job_next`. `st_job_next` gives a job only to a runner whose engine is the one in the job's member's entry in the table now (a member with no engine runs Claude), so a Claude job is never
  taken by a Codex runner or the reverse. Every member's jobs, QA's review jobs and chat included, need a runner of its engine; a job whose engine has no runner waits in the queue.
- **The same limits for every engine** are the runner's, not an adapter's: only the tools the role allows are on the command line, the folder has no git data, and the engine and
  everything it started is stopped at the job's time limit. An engine that cannot be held to these is not given an adapter, unless the owner accepts the gap.
- **What Codex cannot be held to** (`agents/engines/codex.lib`, `codex exec --json`): its own shell tool cannot be taken away, so the role's tools are held for the MCP servers only
  (each gets only the role's tools) and Codex's sandbox does the rest (read-only, or the job's folder only without network when the role may edit); `codex exec` has no turn limit, so a job
  never stops at "turns" (the time limit holds); its own `CODEX_HOME` must hold no MCP server (no flag ignores it); its events name no model, so the model that ran is the one the job asked
  for; a usage-limit notice gives a reset only when it says "try again in N days, hours, minutes". The event and option names are not measured on a real Codex run.
- **What OpenRouter cannot be held to** (`agents/engines/openrouter.lib`, run by `opencode run --format json`): the model is the member's `model` (an OpenRouter id, `vendor/name`, so a model name may hold one `/`, and no part is `.` or `..`),
  given as `openrouter/MODEL`; the key (`OPENROUTER_API_KEY`) comes from the container's environment, never the command line. The shell and web tools
  are always denied, the file tools only as the role allows, and each MCP server gets only the role's tools (a server with none is left out). `opencode run` has no turn limit, so a job never stops at
  "turns" (the time limit holds); its own configuration must hold no MCP server; its events name no model, so the model that ran is the one asked for (a `/` written as `-`); OpenRouter's errors give no reset, so
  there is no limit reset. For the usage and limits of #244 the adapter gives the run's spend (`cost_micro_usd`) and `engine_quota`, which reads OpenRouter's key endpoint: the quota is `unlimited` when
  OpenRouter reports no limit. The event, option and config names and the key endpoint's fields are not measured on a real run.
  - OpenCode's config is given in its environment (`OPENCODE_CONFIG_CONTENT`). It holds the bearer header for the MCP servers, so that header is visible to the engine's own process (the test stand-in writes the whole config to a file); the OpenRouter key is not in it.
- Not built yet (the next tickets of #111): the engine that does not answer (the job says so and waits; it never changes engine by itself),
  the OpenAI-format adapter, and the cost per engine and model. Each further engine needs from the owner an account and key, a cost limit, and a yes to our tickets and code being sent to that company.
- A member may also have a `title` (plain text, at most 60 characters) and a `portrait` (an https URL or a path under
  `/static/portraits/`). Both are optional: the title replaces the role's title (one table,
  `WC_ROLE_TITLES` in `web/core.lib`), and the portrait fills the picture's square slot (the initials show when there is none).
  The portrait in the organisation file is the one source of a member's picture, shown on the chart and on the member page (`portrait`, `initials` in `/api/members/HANDLE`).
- The member page (`/members/HANDLE`, `/api/members/HANDLE`) also shows the team (`reports_to`, `reports`, `colleagues`: who the member reports to, who reports to them, who shares a product;
  each a link to that member, from `reports_to` and `products` of the file) and the memory: the member's notes file `HANDLE.md` in the site repository's notes folder
  (`organization.repo`, `notes` and `branch` of `projects.json`, the place the runner's guides read from; no second copy), as text, with a link to its history on the forge (`memory`, `memory_note`, `memory_history`).
  The notes are the site repository's own file, so only the owner and the maintainer see them; anyone else, a missing file or a forge that cannot be read gets a line that says why.
  It also shows now (`now`: Idle or Running, with `now_kind`, `now_ticket`, `now_url`, `now_since`), the last 20 jobs (`jobs`) and the tools (`tools`, each with its description and the role it comes from).
  The job numbers come from site-tools' `member_jobs`, the one calculation of a member's job numbers (`st_job_numbers`; the page keeps none); the tool descriptions come from the running server's `tools/list`, not from `agents/mcp-tools.md`.
  One page load opens one session to site-tools for both calls (`wc_mcp_begin`, `wc_mcp_end`). The page says which role is the member's own and which roles the server registers a tool for, and that jobs finished before the job record kept their outcome, time and tokens show "not recorded" (no backfill). Times are shown in UTC whatever zone the page runs in (checked 2026-12-15: `web/tests/run` starts the page under `TZ=XYZ-5`; check "177 /api/members/ada: now is the running job, with ticket, link, kind and since" expects "22:13 UTC" and passed, in a full run of 220 passed, 0 failed, with the three "181 ..." session checks passing).
  When site-tools cannot answer, the page says "not available" with the reason (`jobs_note`, `tools_note`); an empty list says it is empty.
- The web UI (`web/serve`; pages and `/api` routes share `web/core.lib`) also has `/projects`: a card per product with its
  repositories, room, team (titles as on the chart), landing rule, open tickets per Worca state (the `agent:` states of `org/labels.json` except `approved`) and the last closed ticket. Each
  repository is read from the forge for its open tickets, its latest closed ones and its open milestones (what is read, and how many
  times, is in the comment on `wc_projects` in `web/core.lib`); one the forge cannot read is marked
  unreadable on its card. The card shows each open milestone with its progress (closed tickets out of all). The backlog ticket is linked when the web config's optional `projects` names the dispatcher's
  `projects.json` (its `pm` entries); "last closed" is the most recently closed ticket; telling a landing from a hand close waits for the recorded status changes (#13).
- **One project and one team (2026-12-16, the owner; `docs/portal-brief.md` 2b).** `/projects` is one row per product: its page and its team, the room and landing
  rule, the first open milestone that has tickets with a meter of it, the tickets in the flow and those closed in 7 days (of the 50 latest closed per repository).
  `/projects/NAME` (`wc_project`) shows the tally (in the flow with its working/review/ready split, waiting on the owner, stopped: `board_state`, as the queue
  counts; closed in 7 days against the week before), the milestones in phases (in progress: open with a story moving or done; next: open with none; done: the
  3 closed last), each a `<details>` holding its stories as ticket lines, the pace charts and what is in the flow now. `/teams/NAME` (`wc_team_page`, the team
  is the product's members as on `/projects`) shows each person with what they work on now (site-tools' `member_jobs`, as the member page), their engine, model
  and effort, and their hours and utilisation over 7 days, then the team's charts. Both have `/api/` twins.
  **One source for every number.** Tickets, milestones and closings come from the forge (the reads above). Hours and utilisation come only from the metrics
  store, by the catalogue's series that Grafana draws: hours = `agent_job_seconds_sum`, utilisation = `agent_busy_seconds_total` ÷ the time (a person's 7 days;
  the team's people × 24 h per day), the review verdicts = `agent_job_outcome_total{kind="review"}` by outcome. The store is the web config's optional
  `"metrics": {"url": ...}` (VictoriaMetrics' Prometheus API, `wc_metrics` the one reader); without it, or when it cannot answer, a chart says why it has no
  drawing, never zero. Charts and meters are inline SVG drawn by the page from the numbers (`wc_bars`, `wc_line`, `wc_meter`): no script, no `style=`.
  **Who may look.** The portal's config `viewers` names the directory group whose members may look, or several separated by commas (`"staff, it"`, the owner
  2026-12-17, so IT logs in without joining the owner's group). One group is webserve's route option; several are checked on every page, API route and `/mcp`
  (`viewer_ok` in `web/serve`), which answer 403 with the groups that may look. A token for `/mcp` keeps the groups its maker had, and `/mcp` checks those.
  **Now (round 5, 2026-12-17).** The home page (`/`, `/api/now`, `wc_now`) answers "what is happening now" on one screen, refreshing itself: what waits on the owner
  (the owner state of the queue, each with its one action), every job running now grouped by project (site-tools' `member_jobs` of every member: who, role, engine
  and model, the ticket, for how long; which test box a job uses is not recorded anywhere the portal can read), what happened in the last 2 hours (the jobs that
  ended, from `member_jobs`; the tickets closed, from the forge; Worca's release commits), what is stuck (blocked, a question, or in the flow with no change for
  24 hours), a health strip (runners busy against each engine box's runners in projects.json `engine_boxes`, the last release and its age, an engine's money left
  and the queue depth from the metrics store) and the tickets closed per day. It is made ahead by the warmer (`wc_warm`) like the other pages.
  **The portal's MCP (round 5).** `/mcp` answers MCP clients (JSON-RPC over HTTP: `initialize`, `tools/list`, `tools/call`, `ping`), read only, with the tools
  `now`, `waiting_on_me`, `projects`, `project(name)`, `team(name)`, `insights(measure, by, range, project, member, engine, model)`, `queue`, `ticket(repo, number)`
  and `search(q)`. Each answers with a short summary, then exactly the JSON of its page or `/api` route (the same `wc_*` function, kept the same way;
  `/api/ticket?repo=&number=` was added for `ticket`). A person logs in to the portal and makes a token at `/mcp/token`: it is shown once, and only its sha256 is
  kept (`WC[keep]/mcp-tokens`), with who it is for and their groups; the client sends `Authorization: Bearer TOKEN`. Who the token is for decides what the
  site's own documents show (`wc_viewer_site`), as on the wiki and search. It is the people's MCP, separate from site-tools (the agents'; agents/mcp-tools.md).
  **Insights and the one chart (round 4, 2026-12-17).** `/insights` and `/api/insights?measure=&by=&range=&project=&member=&engine=&model=` (`wc_insights`) read the
  metrics store with one query: the increase of the catalogue's series per step (`increase(SERIES{filters}[STEP])`, summed, or split `by` the label; 30 minutes over 24 h,
  3 hours over 7 days, 12 hours over 30 days: 48 to 60 points that add up to the range's total). The measures are the catalogue's series (`WC_MEASURES` in
  `web/core.lib`: tokens out and in, `agent_cost_micro_usd`, `agent_job_seconds_sum`, `agent_job_outcome`, `agent_ticket_moves` to closed), each with the labels it may be
  split or filtered by; a choice that is not on the lists, a filter value that is not a known one, or a split the measure has no label for is 400. The 8 largest series by
  total keep their own line, in palette order; the rest are summed as "other". An answer is kept 30 s per query (`wc_cached`). `wc_ichart` draws every chart of the portal
  (`templates/parts/chart.html`, put into a page where it says `<!--chart-->` when the server starts; the burn-up keeps its fields in the milestone, prefixed, since the
  template's lists go two deep at most). The project page's pace charts (agent hours by kind, cost by model), the team page's (hours by member and by kind, narrowed to the
  team's members, and the utilisation per day) and `/teams` (hours by project) come from the same reader; the closings per day and the burn-up come from the forge.
  **Round 2 (2026-12-17).** `/teams` lists one team per product (its lead, size, and hours and utilisation over 7 days from the same two queries by member as
  the team page, summed per team); the menu is Home, Queue, Boards, Projects, Teams, Members, Wiki. A milestone in progress has a burn-up (its stories done by
  each of the last 14 days, from the forge's `closed_at`, against all of them) and a forecast from two numbers only: the stories left and the project's closings
  of the last 7 days (the tally's number); against the due date it is "on track" or "at risk", or says "no due date" (`wc_burn`). Every open ticket with an agent
  label shows how long it has been in that state: the newest event of the forge's label timeline that adds its label (`wc_since`); over 24 h it is marked stuck,
  in the stopped colour, and a ticket with no such event says so. The team page shows each person's hours per day over 14 days as a sparkline
  (`agent_job_seconds` by member) and "working now on PROJECT#N for AGE" from site-tools' `member_jobs`, beside an engine and model chip.
  Left out: the time from ready to landed and the review rounds per ticket, because no series records them (`agent_rounds_capped` counts only the tickets
  stopped by the cap).
- `/board` (and `/api/board`) lists the teams; `/board/<project-manager>` (and `/api/board/<project-manager>`) is that team's Kanban
  board, read-only, plain HTML and CSS. The team is every product the project manager covers; its repositories are read through
  `wc_issues`, once per repository per page load (`state=all`, the 50 most recently updated tickets; a repository that fills the limit is
  named on the page as cut short). Columns: backlog (open, no agent label), the agent states in flow order (`WC_STATES` in `web/core.lib`, the one
  list the pages use; the tests check it against the agent labels of `org/labels.json`), and done (closed in the last 14 days). A transient `agent:approved` ticket has no column and is
  left out. Rows are epics: a forge milestone by title across the repositories, then "no epic". A card is number and title (linked to the
  forge), repository, assignee and age; the age is the time since the ticket was last updated (closed, for done), as the forge does not
  record when a label was set. An unreadable repository is named on the page. Moving a card waits for the one status gate (#13).
- **Closed per day on the home page (#303):** a table of the tickets each product closed on each of the last 14 UTC days (today included), counted on every
  page load from the forge's closed tickets of the product's repositories (`wc_closed` in `web/core.lib`; no copy is kept). The products that the maintainer
  works (`worked_by: maintainer`) are not listed among the others: their count is one line, Worca, after them. A repository the forge cannot read is named
  on the page and counts nothing. The title says the unit (tickets). A day with no ticket closed says "nothing yet" in its cell, and so does the total of a row with none in the 14 days.
- **Pages that update themselves (#132):** the home page, the queue and a team's board ask again while they are open, by one shared file, `web/static/refresh.js`
  (no page has its own). A page opts in with `<main data-refresh="N">` and marks what may change with `data-live="NAME"`; the script asks the same page
  again (the same reader, no second path), redraws only a region whose markup differs (so the reader's scroll and place stay), shows "Last updated TIME", and,
  when the portal cannot be reached, says so and keeps the last good view. N is the web config's `refresh` (seconds, 5 to 3600; 0 is off; unset is 30), checked by `--check`.
  The ask is in one function, `ask()`: when the stream (#109, after itdlabs/hibr#711) comes, only that function changes.
- **One page frame (#233):** the header (brand, menu, search box, light/dark toggle, login) and the footer are `web/templates/header.html` and `footer.html`, joined around every
  other template by `web/serve` at start-up (webserve's templates have no partial); a page template holds only its `<main id="main">`, and a test fails when one has its own
  `<header>`, `<nav>`, `<footer>` or document wrapper. The menu is the one list `WC_MENU` in `web/core.lib` (a name, a link, the page names that mark it; a child entry starts with `-`
  and shows in its parent's drop-down); `wc_frame` turns it, and the footer's facts, into the page's JSON, and marks the page's own entry. The colours are `light-dark()` pairs in
  `web/static/worca.css`, so they follow `prefers-color-scheme` until the toggle (`web/static/frame.js`, saved in the browser's `localStorage`) sets `data-theme` on `<html>`.
  The footer says: the Worca release (one more than the highest `worca@0.2.N-1.cbs` in the recipe folder of the product that has a `release` entry, under the tree the page runs
  from, which holds `recipes/` as installed; the number the dispatcher gives the next recipe; "not known" without one), the organisation's commit (the first 7 characters of
  `org_get`'s `version`; "not known" when the portal read the files or site-tools did not answer) and a link to `WOW.md` in the guidance repository (`wiki.guidance_repo` of `projects.json`, see "The wiki") on the forge.
- **Search (#127, part 2 of #106):** a box on every page of `web/serve` sends `?q=WORDS` to `/search` (and `/api/search`). The one index is `wc_search` in
  `web/core.lib`: it reads the documents (the product repositories' Markdown on the default branch), the tickets (open and closed, at most 500 a repository), the members
  and the decisions from what was kept ahead and the organisation file. A member's call never pays for a forge read of tickets or comments (#549: they cost 43 s a call warm on the
  live site, with the documents kept; #525 had kept the documents). Kept, under `$SITE_JOBS/search`: a document's text once per commit of the default branch (`wc_raw`), and for each
  repository the stores `tickets.REPO` and `comments.REPO` (`wc_kfill`: a mark, the forge's newest `updated_at`, then one line per ticket or per owner-word comment). The one
  that keeps them current is the warmer, `agents/search-warm`, a one-shot the dispatcher's pass starts and does not wait for (a pid lock, one log line per run). It calls the
  functions search calls: `wc_kfill` asks the forge only for what changed since the mark (`since_pages` in `web/since.lib`, the one reader of a forge list from a mark, shared with the
  dispatcher's closed-ticket read for the snapshot), asks again from the mark itself and merges by id, then writes the store whole; `wc_docs` and `wc_raw` keep every
  document's text for the branch's present commit, so a landing is read by the warmer and not by the next member. A new ticket or comment is found after the next pass: nothing is
  kept by age. A store that is not made yet is said in the result's note ("The tickets of REPO are being prepared") and the forge is not asked in its place. A deleted comment is
  not known to be reported by `since` and may stay in the store (unchecked, `agents/tests/README`). The portal's own warmer (`wc_warm`) fills the same stores for its `/search`. The MCP
  tools of part 3 call the same function. A result says its kind (document, ticket, member, decision), has a link, the place it is from and a short piece of the text, which is data and is
  escaped by the page. A *decision* is an owner-word comment (see "The owner's word"): it starts with `<!-- agent-owner-word -->` and is by the owner or a member whose role
  may call `owner_word` (the dispatcher's rule); only the owner's words are indexed, not the marker, the header or the closing line. An ADR is a document, never a decision.
  A site product (`worked_by: maintainer`) is not read at all for anyone but the owner and the maintainer: its documents, tickets and decisions are in no result, count or error.
  A search reads at most 200 documents a repository, from the kept texts.
- Every member's display name and profile say it is an AI.
- Generated from it: directory users, homes, forge and chat accounts, each member's own forge token, forge teams, rooms, and the table
  the MCP server and the dispatcher read (org/table: each member's role, reports_to, products, repos and tools). That table is the owner-applied one: it holds the tools;
  the rest is read live (see "One live organisation file").
- Products may live in several forge organisations (the config's `forge.org` lists them, spelled as the forge spells them; the
  generator's account owns each). A product's repos are all in one; its team is made there, and the dispatcher's team is made in
  every organisation that holds a project repo. A repo that moved stops the generator until the file names its new place. A product's
  team left in an organisation its repos moved out of loses our members and its repos; it is never deleted.
- A member never holds a long-lived key: the engine reads untrusted ticket text and could be led to post what it can read. Each job
  gets its own key, naming the member and the one ticket, revoked when the job ends; the server acts with the member's forge token,
  which only the server holds.
  Nothing generated is edited by hand.
- **The generator** is a planner and drivers. `org/plan` (no network) compares the file with a snapshot of what exists and lists the
  actions in order; the drivers gather the snapshot and carry the actions out. It acts only on accounts in its own directory group
  (`worca`, which carries no platform permission); a member whose handle already exists outside that group stops the whole plan. It
  never deletes (a member taken out is disabled), never touches the owner or a maintainer, and gives every member the same fixed
  groups (`staff`, so chat and the forge let it in, and `worca`). Every display name ends in "(AI)". A member never gets a shell: its login shell is nologin, the generator refuses to run while any member has an SSH key in the directory, and every host that runs sshd on directory logins denies the `worca` group (`DenyGroups worca`), because an app password binds like any password. Applying needs the sha256 of the
  approved file and refuses any other; a second run plans nothing.
- The generator talks to the forge, the directory and chat directly, not through the members' MCP server: it holds the forge
  organisation's owner token, which must never sit on the server members use.


## One read model (round 7, the owner 2026-12-17)

The owner: "a single layer that remains updated, and that is where you query, and everything else does." The portal had read the forge itself, page by page,
and pages took from 2 seconds to 2 minutes.

- **One writer: the dispatcher.** At the end of every pass it writes `$SITE_JOBS/snapshot.json` whole (a temporary file, then a rename; one log line and the pass
  goes on when it cannot): `made`, `pass_seconds`, `release` (the newest one it wrote: version, commit, at; `release/PROJ.info`), `repos` keyed by the repository
  with `%` for `/` (`repo`, `project`, `open`: the tickets the pass listed anyway, in the forge's own fields plus `board` and `state_since` from board-seen; `closed`:
  the last 14 days, read with `since=` so only what changed is read (`$SITE_JOBS/snap/REPO.closed`); `milestones`: read at most every 5 minutes), `jobs`
  (`queued`, `taken` with since when, `finished` in the last 24 hours with outcome, time and tokens, from `done/`), `members` (the table), `engine_boxes` and
  `max_concurrent`. A long backlog (over 50 open) is listed as the pass lists it: the labelled tickets and the owner's, so an unlabelled ticket of a long backlog is
  not in it (a milestone still counts it, from the forge's milestone numbers).
- **One reader door: site-tools.** `snapshot_get` (read only; the portal's key and members) answers the file as it is.
- **Who reads it.** The portal's warmer pulls it about every 10 s into `WC[keep]/snapshot.json` and makes every kept page from it (`wc_warm`, the one builder, under
  a lock folder `WC[keep]/build.lock`, one stderr line per pass: how long, what failed). The portal's one forge reader `wc_fetch` answers from the snapshot first
  (`wc_snap_route`: open, closed and all tickets, a ticket, its time in state, milestones, the release), and `member_jobs` from its jobs; only the wiki's documents,
  trees still go to the forge (the search's tickets and comments are its own kept stores, "Search"). A request never builds a page: it serves the kept page whatever its age (its age line says it), or a small
  "being prepared" page (503 on `/api`) until the warmer has made one; only an Insights view of any choices is made on request (the metrics store), and the default
  views are made each pass and kept 5 minutes. With no snapshot at all (an older site-tools, or before the first pass) the portal reads the forge as before.
- The people's MCP (`now`, `waiting_on_me`, `projects`, `project`, `team`, `queue`, `ticket`) answers from the same kept pages and the same snapshot.

## Money and quota (#485, the owner 2026-12-16)

The owner sees, on one board ("Money and quota", `agents/metrics.json` boards), how much is spent and how long until something runs out. Every number has one source.

- **Each run's cost.** An engine that reports what a run cost (OpenRouter's adapter: `cost_micro_usd`, the sum of the steps' cost) gives it to the runner, which sends it with
  `job_done`; site-tools counts it as `agent_cost_micro_usd` with the labels of the token counters (project, kind, member, role, team, model, effort, engine). The board
  shows it in dollars (`scale`): the last 24 hours beside the same 24 hours a week earlier (`last_week`), and the spend by model, person, team, project and kind. The key's
  limit, what is left of it and the balance have a panel each.
- **A pay-as-you-go engine's money.** Only the runner of that engine holds its key (in the container's environment). At most every 10 minutes (`RUNNER_MONEY_EVERY`) it
  asks its provider through the adapter (`engine_quota`: OpenRouter's `GET /key` and `GET /credits`, the key in the request header only) and reports the figures, never the
  key, to site-tools (`engine_money`): $SITE_JOBS/engine-money/ENGINE holds the last report and ENGINE.days one usage snapshot per UTC day (the last 14). The dispatcher
  makes `worca_engine_money_usd{engine,figure}` from them (the provider's limit, remaining, usage, usage_daily, credits, credits_used, and its own balance, headroom and
  spend_7d) and `worca_engine_days_left{engine}`: the headroom at the spend per day of the last 7 days (with under a day of snapshots, at today's spend). A report over an
  hour old gives no series. The alerts on days left and on a window's use, and the engine mix against the owner's target, are #500.
- **A plan's windows.** Site-tools keeps each engine's token ledger ($SITE_JOBS/engine-tokens/ENGINE, one line per job that ended: its tokens in, out and cache, the last 8
  days). For each window of the engine's quota in the table (`engines.ENGINE.quota`: `[{"window": "5h", "tokens": N}, ...]`, from the organisation file), the dispatcher
  pushes `worca_engine_window_used{engine,window}` beside `worca_engine_quota`; an engine with no quota gets 5h and 7d. When an engine itself says it is at its limit, `worca_engine_limit` holds the reset (the board shows the time until it).
- Not here: a plan's own meter (Claude's and Codex's plans give no API for it), so a window's use is Worca's own count of the tokens it spent, against the quota the
  organisation file names.
## One live organisation file
One place changes the organisation: the owner's file in the site's repository on the forge. `projects.json` names it: `"organization": {"repo": "OWNER/NAME", "path": "organization.json", "branch": "main", "every": 30}`
(`path`, `branch` and `every` are optional; those are the defaults).

- **One place reads it: the dispatcher's pass (#188).** Only `jb_org_refresh` (agents/jobs.lib), called from `org_step refresh` in the pass, asks the forge, every `every` seconds. It asks for the last commit
  of each path the record is made from (the file, the notes folder, and `WOW.md` and `roles/` when `organization.guides` is set), not for the branch head: a commit to any other file of the site's repository
  (the platform commits every stored deployment there) changes nothing and costs no fetch. When one of those commits is new, the file at the head is
  checked with `org/check`, and `org/table` makes the live table from it. It keeps it under `$SITE_JOBS/org/` (the last good file, its commit, the live table); a restart reads them there.
  A refresh works in `$SITE_JOBS/org/work` and moves each file into place with `mv`, `version` and `watched` last; a refresh that is killed leaves the last good record in use, and the next one removes `work/` first.
  Site-tools, the receiver and the dispatcher's chat loop do not ask the forge, and a session start of site-tools never waits on it: they read those files on the shared volume (`$SITE_JOBS`) through `jb_table`, the one reader. The runner asks `org_get` (site-tools), which serves the file, the table and the commit.
  (Before #188 every site-tools call ran the refresh inside the session start: on 2026-12-13 a new commit made each start refetch the file and every guide, past the start timeout, and no job ran for 42 minutes.
  The commit-to-outage link was observed in the metrics and the logs, not reproduced.)
- **A file that fails is never used.** The last good one stays, and the dispatcher says the reason once in #it (`chat.it_room`, default `#it`): each alert is a file in `$SITE_JOBS/org/alerts/`, taken by a rename so only one of the dispatcher's two processes posts it, and it stays until chat takes it. A forge that cannot be asked changes nothing: the last good file is used, also after a restart. Only a hex commit id (7 to 64 characters) is taken from the forge's answer, since it names files and goes into URLs.
- **Settings (worca#129).** `organization.notes` is the folder of the members' notes in that repository (default `notes`). `organization.guides` is the folder holding
  `WOW.md` and `roles/` (`.` is the top); without it the handbooks and the WOW are the Worca package's own.
- **New settings (accepted first, see "Two steps").** None is required; a site without them works as before.
  - `projects.json` `organization`: turns on the live file. Without it, `org_get` answers from the file site-tools already has (`organization_file` in `projects.json`) and the applied table
    (`SITE_TABLE`); the runner's guides are made from that file with `org/guides` (the package's WOW and handbooks, no members' notes), and the version is the file's sha256.
    The readers are the same; only the source of the file differs. `search` and `document_read` read the same two files.
  - The portal asks `org_get` (`part=web`) for the organisation (#221).
  - The portal's config: `site_tools` (`url`, `key_file`) and `keep` are required (#231 accepted them, #186 requires them). The file settings `organization` and `table` are gone, with no fallback: `web/serve`
    (`--check`, `--check-shape` and the start) refuses a config without `site_tools.url`, saying that the organisation comes from site-tools, not from a file.
  - No deployment ships an `organization.json` (#186): on 2026-12-13 the runner's and the portal's own copies of the site's file failed the stricter `org/check` (#79) while the gate had only checked site-tools' copy
    (0.2.87 and 0.2.88 were rolled back). The one file is site-tools' (`organization_file`, or the live record); the runner's guides and the portal's table are asked from it with `org_get` at start, so the gate's `org/check`
    on that file is the check of everything the release starts on. A one-shot that fails still names the file and the rule (`org/table`: "FILE does not pass org/check").
  - A start while site-tools is down, or answers with no guides yet, does not crash-loop: the runner's start waits and asks again (it returns "org_get: ..." and keeps its last guides; while site-tools is away it retries its hand-back, test 78; with no guides yet it asks again, test 316); the portal starts (its start checks read `keep`, not site-tools),
    uses the last good pair in `keep` and answers 503 until it has one.
  - The worca package recipe declares the runtime package `hibr-mcpc` (the client, `lib/mcpc`) that `web/serve` loads when `site_tools` is set (#231); the release gate checks it (#238, "Releasing Worca").
  - To turn them on: add `organization` to `projects.json` (once the owner has decided where the live file is read from and has given the dispatcher the read it needs), and `site_tools` and `keep`
    to the portal's config. Nothing has to roll back.
- **The limits stay with the owner (#130 decided: "yes with the limits").** The held settings, all of them in this one list, in the live table:
  - each member's role, `may` (the tools its role may call), products and repos;
  - each member's `engine`, `adapter`, `start`, `model` and `effort` (so the `engines` setting: which program a member's job starts, with which model);
  - each project's `owner_lands`, `worker`, `test_pool` and `release`.

  They come from `SITE_TABLE`, the table the owner applied with the generator, never from the landed file (`org/table` with its second argument). A member the applied table lacks is a plain member with none, running Claude;
  a project it lacks is the owner's to land, worked by the engineer, in the default test pool, with no release. So a landed change to any of them gives nothing until the owner applies it; a name, a room, a team or a skill is live within the interval.
  `org/plan` shows such a change as a `table-write` line (the sha256 of the new table), so it is in the fingerprint the owner approves.
  Who may change the file does not change: it is the owner's, in the site's repository; accounts are still made only by the generator, on the owner's approval of its plan.
- **The version is a number.** `worca_org_version{part,commit}` says which commit a part runs on; `worca_org_rejected` and `worca_org_unreachable` count the two failures. The dispatcher and the receiver report the commit they find on the shared volume, which is the one site-tools wrote, so the difference alert (over 2 minutes) mostly catches a stuck site-tools or runner; it cannot show a part that reads a different copy of the volume.
- **The metric is for the live path.** `worca_org_version` is reported for `part=web` only when `organization` is set (the live path). Without it, `org_get` with `part=web` reports no commit; with `part=runner` it still returns the version of the file.
- **The guides are in the same record.** At the same commit, site-tools also reads the site repository's `WOW.md`, `roles/ROLE.md` and `notes/HANDLE.md` and builds the bundle with `org/guides` (`$SITE_JOBS/org/guides.json`). The file and the bundle are one record: if `org/check` or `org/guides` refuses (a draft role prompt, notes for a non-member), neither is used, the last good ones stay and #it gets the reason. A forge that cannot be read for the guides changes nothing; it is tried again.
  Handbooks, the WOW and notes are text, not rights, so they are live within the interval; a text that starts with the DRAFT marker is still left out. The runner asks `org_get` with `part=runner` at its start and again at every job (no `guides.json` file, no `RUNNER_GUIDES`); when site-tools cannot answer it keeps the last guides it had. That call counts the commit as `worca_org_version{part="runner"}`.
- **The web page asks too.** `web/serve` has no organisation file and no table of its own: its config names `site_tools` (`url`, `key_file`, an observer key) and `keep` (a folder). At every request it asks `org_get` with `part=web`, which counts the commit as `worca_org_version{part="web"}`. A good answer is also written to `keep`; when site-tools cannot answer, or answers with something that is not the file and the table, the last good pair in `keep` is used (also after a restart) and the reason goes to the web server's log. A web page with none yet answers 503. Because a page only asks when someone looks, an idle web page's report ages out of the difference check after 5 minutes.
- **The parts cannot disagree unseen (#79).** Three settings must agree, and each has a check. (1) `org/check` fails when a role's handbook (`roles/ROLE.md`, not a draft) names between backticks a tool that exists on the MCP server and its `may` does not hold, naming both (`search` and `document_read` are every member's). (2) When the dispatcher starts, it asks chat as each member of the table, through the application service (`GET /account/whoami`), whether the member may speak; a member chat refuses is a log line, `worca_chat_cannot_speak{member}` and one alert in #it naming the member (a member chat could not be asked is asked again at the next step). (3) A tool call site-tools refuses because the member's role may not use the tool is counted as `worca_tool_refused{member,tool}` and is an alert in #it, said again only after an hour for the same member and tool.
- **`projects.json` stays a file.** It has other readers (the dispatcher, site-tools, the receiver), and following the same path would need a second mechanism, so it is left as it is.

## The wiki

The portal's `/wiki` is a view of the repositories: it reads each document from the default branch on every request and copies nothing. It opens with the guidance, then lists each product's Markdown documents. The guidance is read from the repository named by `wiki.guidance_repo` in `projects.json` (`"wiki": {"guidance_repo": "OWNER/NAME"}`; the footer's WOW link uses the same one; without it — a missing key or a JSON `null` — there is no guidance and no link; the owner sets it on the live site, and `org/check` refuses a value that is not OWNER/NAME), and every member who can open the portal sees it. A guidance document is shown there only: its product's tree and count leave it out. A guidance repository the forge cannot read, or a level with no file, shows no guidance for that level and never fails the page. Site documents (a product with `"worked_by": "maintainer"`) are shown only to the owner and the maintainer: not in a list, a count or a title.

The wiki's guidance levels come from one list, `WC_LEVELS` in `web/core.lib`, widest to narrowest: company (`WOW.md`) and role (`roles/*.md`) today. A level with no document is not shown. #107 extends that list with its team, job and person levels; nothing else changes.

## Roles
| role | per | does |
|---|---|---|
| assistant (chief of staff) | owner | talks with the owner; turns requests into tickets for the right product; brings approvals |
| product manager | product | owns the backlog and PRODUCT.md: what and why; writes acceptance criteria on every ticket |
| architect | product | owns the architecture doc; shapes how; removes what is not needed |
| project manager | product | leads the team (see Reporting lines); orders the backlog, marks tickets ready and assigns the engineer, splits what is too big, chases blockers |
| designer | product | owns the look and the flow of what people see (web, UX); writes the brief a visible change is built against (#134) |
| engineer | skill | builds a ready ticket in any product that needs its skill |
| QA | product | checks a change against the ticket's criteria; never QA of a change it wrote or specified |
| maintainer | site / platform | operates the running systems, and changes the site's own repository (a product with `"worked_by": "maintainer"`). Product teams change code. |

## The forge does the work tracking
| need | forge feature |
|---|---|
| who may change which repo | one team per product, generated: read its repos, write issues; no member writes code (the dispatcher alone lands; it is an account of its own, never a member: the generator gives it its own team, worca-dispatcher, writing code and issues on every project repo and holding it alone, and invites it to every product room so it can post there). Every project repo carries Worca's labels (org/labels.json), set back by the generator when they drift. The generator also reads the running MCP server back (its server_status tool, with an observer key: the version and the sha256 of the table it reads), so a plan is never empty while the server runs another table; deploying the server is the site's, and apply stops at that check until it is done. Every run reads each team's rights back, and a team with any other rights (a unit raised, all repositories, making repositories) is set back |
| what next, in order | the ready label and milestones (a milestone = an epic, a goal with its tickets) |
| who does it | the issue assignee, set by the project manager with "ready" |
| state | labels (ready, in progress, QA, blocked, done); the timeline records who set each |
| blockers | issue dependencies |
| time worked | tracked time per member, added under the member's own name by the MCP server acting as it (the forge credits time to whoever adds it, never to another user) |
Not used: project boards (no API in Gitea 1.25). A filtered issue list is the board.
Checked on the forge in use (2026-12-06): a member's forge account is made by its first API login with its directory credentials, and it
can set its own full name and profile; the issue timeline names who set each assignee; tracked time always goes to the caller.
Chat likewise: the first login makes the account, which then sets its own display name.

## How work flows (one path)
1. The owner talks to the assistant or a product's PM in chat. They write the ticket, with acceptance criteria.
2. The architect comments where the "how" matters.
3. The project manager marks it ready (criteria present, fits one job; too big: split) and assigns the engineer. The dispatcher accepts
   "ready" only from that product's project manager or the owner.
4. The dispatcher starts the assigned engineer. No claiming, no discussion round: objections go on the ticket. More load means more
   copies of the same engineer.
5. The engineer builds; QA checks; it lands. Two gates only: "ready" before, QA after.
6. Every state change is posted to the product's room.

Members talk to each other on tickets, never in chat. Chat is for the owner: a room per product family and a general room; the assistant
sits in every room (the owner can also start any member there by name, see "Talking with a member in chat"); a product's PM, architect and project manager sit in its room. Support rooms come when a product has outside users.

The owner also talks with staff directly: a private room with each member, rooms with a few members the owner picks, and one room
with everyone. What a member should take from such a talk becomes a written change, never something it quietly remembers (see Memory).

## Two steps: a release never fails on the settings the site runs today
A release never fails on the settings the site runs today. The runners run the new `org/check` on the site's file at start, and a release the platform rolls back
is marked bad and costs the running jobs their work (worca 0.2.35 and 0.2.36, #120). So a new setting in the organisation file (or `projects.json`) comes in two steps:
1. **Accept.** A release first accepts the new setting, and a file without it keeps working as before. Nothing is required. The site then adds the setting.
2. **Require.** A later release may require it, once the site has it.

`engines` is at step 1: a file without `engines` passes `org/check` and `org/table`. Then a member's `engine` must be `claude` (or left out), and its `model` and
`effort` are plain words, checked against no list (`org/check` keeps no list of models). With `engines`, every member's `engine`, `model` and `effort` are checked against it
(see "Engines").

The rule is kept by the dispatcher (see "Releasing Worca"): before it writes a recipe it runs the landed commit's `org/check` on the site's organisation file, given as
`organization_file` (a path) in `projects.json`. If it fails, or the file is not given, no recipe is written and the ticket says why.
The same `org/check` is also run before the push (#498): in a project that releases, `land()` unpacks the patched tree and runs its `org/check` on `organization_file`. If it refuses, nothing is pushed, the ticket says why and is marked blocked.
It also runs the start-up checks of the parts on the site's settings (#129): `org/guides` on that file (what the runner waits for), when `projects.json` names no `organization`, and
`web/serve CONFIG --check-shape` for the portal config named by `web_config` in `projects.json` (a path).
It checks the shape only: JSON, the settings and their values (`refresh`, `site_tools.url` starts with http:// or https://, paths absolute).
It reads no file the config names, so the gate never needs the portal's secrets (the forge token file, the site-tools key file);
`web_config` may name a copy of the portal's config, and no secret is copied.
Whether those files can be read is the portal's own start-up check (`--check`), which the platform rolls back on (ADR-0323).
A bad shape stops the release the same way.
A `projects.json` that names no `web_config` does not stop it (as #120): the release goes on, with a warning on the ticket. The gate's own warnings are that and a missing `platform_api` or platform login; the other warnings are those of `org/check` and the portal's `--check-shape`.
When `organization` is set, the `org/guides` gate is skipped (the live file's guides are read from the forge, which a gate cannot check): only `org/check` runs on the file, so the runner can still wait on guides in that case.

## Landing and the changelog
The base of every job and landing is the repository's own default branch (`default_branch` of the forge's repository, read by `jb_branch` in `agents/jobs.lib`; no
product names its branch, and none is assumed to use `main`). `queue_job` reads it when a work or review job is made and stores it in the job (`branch`): the snapshot
(`archive/BRANCH.bundle`), the runner's clone and the patch base use that one value. A landing and the release recipe read it again when they run.
`land()` in `agents/dispatch` applies the approved patch to a fresh clone of that branch with `git apply --cached --3way`: the branch moving in a file the patch touches
is no reason to redo the work. Only a real conflict sends the ticket back (`agent:ready` once, then `agent:blocked`).

The two reads of `default_branch` (job made, landing) are deliberate. A branch renamed between them fails clearly at the first step that needs it: a snapshot of the old
name is a 404 from the forge, and the runner hands the job back as a tooling failure naming the repository and the branch; a landing after the rename reads the new
name and lands there (`Landed on NEW as ...`).

A job queued before `branch` existed has none, and `job_snapshot` refuses it (`job ID has no branch`): no fallback reads the branch there. The runner hands it back as
`failed` (`no repository snapshot`), which is not a tooling failure and does not count toward the breaker. When this change is deployed, requeue such jobs once: wait
until no work or review job is queued or taken, or afterwards set `agent:ready` (work) or `agent:review` (review) again on each ticket that was blocked this way. The dispatcher then
makes a new job with its branch.

`CHANGELOG.md` is written by the dispatcher alone (`changelog_add()`), in the same commit as the landing: one line `- #NUM: TITLE. SUMMARY`, first under
today's (UTC) heading, which is added by the day's first landing. The summary is the engineer's last reply collapsed to one line (at most 500
characters): the runner puts it in the body of the patch's commit message (`make_patch`), and the dispatcher reads it back from the patch. A patch
that carries a change to `CHANGELOG.md` has that part left out (`--exclude`), so the file can never conflict, and the review sends such a patch back
(`roles/qa.md`). A project whose default branch has no `CHANGELOG.md` gets no entry. Why: every landing used to move the top of the file, so each other
approved patch failed to apply and its work and review round was lost (#250).

## Releasing Worca (the only release path)
Worca ships as one package. Its recipes live in Worca's own repository, in `recipes/package/`, one file per version
(`worca@0.2.N-1.cbs`), and the newest recipe is the template for the next. A product opts in with a `release` entry in the
organisation file: `"release": {"recipes": "recipes/package", "package": "worca"}`; `org/table` passes it on to the project, and a
product without one gets no recipe.

A landing does not release by itself (#302). `land()` records the landing as pending (`$SITE_JOBS/release/PROJECT.pending`: the newest landing's commit and ticket) and the dispatcher releases
what has landed at most once every `release_every_minutes` (`projects.json`, a whole number of minutes, 0 or more; empty or missing means 240, the one default, `RELEASE_EVERY_MINUTES` in `agents/dispatch`; 0
releases every landing). The time of the last written release is `$SITE_JOBS/release/PROJECT.last`. A landing inside the interval says on its ticket that the release waits for its batch; the first pass after
the interval has run out releases the pending landing, so three landings in one interval give one recipe and one roll. A ticket labelled `release:now` (set by the owner or IT, for an outage fix) releases at once
when it lands, with everything that landed before it; the same label from anyone else is ignored and said on the ticket. A release that fails is said on its ticket and ends the pending landing: the next landing writes the next version.

A release (at once, or when the batch is due, `release()` in `agents/dispatch`) runs these steps for the pending landing:
0. runs the release gate of the **landed commit**, `agents/release-check` from that commit (never the dispatcher's own copy), with the site's settings:
   `organization_file`, `web_config`, and whether `organization` is set (see "Two steps"). The gate decides what is refused and which settings are needed. Two things only warn
   (a line `warning: TEXT` on its output is said on the ticket): a `projects.json` with no `web_config` (the portal's config shape is not checked), and a missing `platform_api` or platform login, one warning for each that is missing (the packages are not checked against the platform; the login file's trailing whitespace is cut), besides any `warning:` line of `org/check` or the portal's `--check-shape`. The gate also refuses a release whose `web/serve` (or `web/core.lib`) loads a
   hibr library `lib/NAME` (found by the library name in the load of `$d/NAME.hibr`, not by the text of one line) that the newest recipe does not declare as the runtime package `hibr-NAME`,
   and a release whose newest recipe names a runtime package the platform does not know: the gate asks the platform's package catalogue, `GET /v1/pkg/NAME` on `projects.json "platform_api"`
   with the read-only platform login (`SITE_PLATFORM_TOKEN_FILE`, in the dispatcher's environment: `user:app-password`, sent as HTTP Basic, the platform's REST API takes no Bearer; never printed), and refuses on a 404 (#238). There is no list of packages in the gate; the platform is the one
   list. With no `platform_api` or no login the gate skips that check and says so in a `warning:` line (a new required setting is optional in its first release, #257, #269).
   The gate takes the recipe folder and package from its arguments 4 and 5 and, when they are missing or empty, uses this repository's own (`recipes/package`, `worca`), so a dispatcher that passes only three arguments is still judged (#279).
   The library check reads the newest recipe only (it is the template of the next); the platform check reads every recipe. If it refuses, or the landed commit has no `agents/release-check`, the dispatcher stops here:
   nothing is published and the ticket says why: the refusal line comes first, the warnings the gate said before it after it. So a landing that fixes the gate is judged by the fixed gate;
1. takes the next version: 0.2.N, one more than the highest recipe in the folder;
2. fetches the forge's archive of the landed commit (`FORGE/REPO/archive/COMMIT.tar.gz`, no token, as the package source does) and
   measures its sha256;
3. commits `recipes/package/worca@0.2.N-1.cbs` to the default branch as the landing identity: the last recipe with only the version, the commit
   (in the url and in the metadata), the sha256 and the changelog text changed. The url is `RELEASE_SOURCE/archive/COMMIT.tar.gz`, where `RELEASE_SOURCE` is
   `projects.json "release_source"` (an http(s) address without a trailing slash, such as `https://forge.example.org/owner/worca`). With no usable `release_source` nothing is published and the ticket says so;
4. says the version on the ticket and counts it (`agent_releases{project}`).

The recipes name the release source: the site forge's address, the same as the site's `release_source` (the owner decided this on 2026-12-14, "Accept the forge address"). The previously released dispatcher writes each recipe from the last one and keeps its url prefix, so a placeholder prefix gave every new recipe an address the platform cannot fetch (#289). The sha256 is
measured from the forge's archive, so only the forge address verifies. The recipes differ from the platform's copies on purpose: those copies name the placeholder `https://forge.example.org/owner/worca`, which was never fetchable.

`org/tests/run` checks that rule: it fails when a recipe names the placeholder or when the last recipe, the template of the next, does not give a url at the forge address. It also scans every tracked file and fails when one holds the site domain, an RFC 1918 address or a name from
the file `SITE_NAMES_FILE` (one name per line, given by the site, never kept here). The variable is optional: the test boxes run for a public repository and carry no site names (IT's answer on #266, 2026-12-19), so a run without it prints `no site names checked (SITE_NAMES_FILE unset)` and scans for the domain and private addresses only. A variable that is set fails the run when its file is missing or holds no name. The landing runs on the site, and IT gives that run the file. The one exception is the forge address in a recipe's `url`.

The recipe commit is not a landing: nothing reads pushes to main, so it starts no plan, no deploy and no further recipe. If any
step fails, the ticket gets a comment saying why; the landing stands, and the next landing writes the next version. This is the
only release path: no one writes a recipe by hand, and no other job publishes. The package source on the platform reads the folder.

The running dispatcher keeps only what a landing cannot change: the archive is measured, the recipe is the last one with five lines changed, and the commit is
the landed one. Everything else about the gate lives in the landed `agents/release-check`. A refused release is therefore fixed by landing a fix, never by a push
from the owner or IT: the fix is judged by its own gate (#170).

**A new setting is never required in the release that introduces it (#257).** The running release refuses a key it does not know, and the new release refuses a
file that lacks a key it requires, so a site file that passes both does not exist: the site is locked out and nothing can be released. So a new required key is
optional in the release that introduces it: `org/check` reads it as missing with a default and prints a `warning:` line, which the gate says on the ticket. The site adds the key
once that release is live, and a later release makes it required. `agents/release-check` refuses a release whose `org/check` refuses the site's file, whatever the
reason: it does not tell a new required key from any other refusal (a broken file, a typo), so its message names this rule only as a possible cause.
It does not look for an unknown key itself. (Same kind of deadlock as #201.) The engine `quota` is the first case (#257); `org/check` says when it becomes required.

## How runners are shared
Chat and ticket work use the same runners and the same queue; `st_job_next` in `agents/site-tools.hibr` is the one place that chooses (no second queue).
- **Chat first.** A runner asked for a job takes a waiting chat job before any other job, oldest first. A member answers one chat job at a time, but two members
  can answer at once when a runner is free for each.
- **One runner kept for chat.** `chat_runners` in `projects.json` (default 1) is how many runners are never taken by ticket work. A runner takes a work, plan or decide
  job only while fewer than `max_concurrent` − `chat_runners` − (the `maintainer_runners`) of those jobs are running, so with every other runner busy one
  runner is still free for chat. The maintainer runner is not counted and not held back; it takes no chat job. A runner key is one runner, so the number of
  runner keys must be `max_concurrent`; the check is made when a runner asks, by counting the taken jobs.
- **One person, one job at a time** (the owner, 2026-12-18, docs/direction.md 6b; `projects.json "one_job_per_member"`, default true, `false` hands out a member's
  jobs in parallel as before). A member who holds a taken work, review, plan or decide job is given no other of those kinds: `st_job_take` skips that job and hands
  out the next free one of someone else, so no runner idles while other members' jobs wait. Chat and apply jobs do not count and are never held back (anyone
  answers while working). The maintainer runner keeps its own rule on top (maintainer jobs only). Two runners asking at the same moment cannot both win for one
  member: after taking, the one whose taken file sorts later puts its job back (`st_one_clash`). A held-back job stays in `queued/`: it is not lost, not
  requeued and costs no try (only a taken job can be lost). The dispatcher's snapshot marks it with `waits_for` and `busy_on` (`REPO#N` of the job the member
  holds), and the portal's queue shows "waiting for NAME (busy on REPO#N)" on its ticket.
- **A project manager's plan and decide do not deadlock.** Both are the same person, so a decide waits while the plan job runs, and the other way round. Neither
  job waits on the other: a plan job marks tickets ready and ends; a decide job answers a question already on a ticket and ends. The worker whose question it is
  waits on the ticket, not on a job, so the decide is taken as soon as the plan job ends (each ends within its time limit; a lost one is requeued as before).
- **Within 5 seconds.** An idle runner asks again every 2 seconds, and the chat loop queues a message within 2 seconds, so the free runner has it within 5.
- **A late message is counted.** A chat job taken more than 30 seconds after it was queued is counted in `worca_chat_waited{member}` (shown on the board, the
  Grafana dashboard, as "Chat that waited over 30 s, in all, by member").

## When a runner stops
A release restarts the runners. A job a runner holds is never lost by that, and it never costs a try (a try is counted only when a job is lost: taken and not
handed back within its time limit plus 10 minutes, `requeue_stale` in the dispatcher; see "Tooling failures" for what a loss does). This holds for every kind of job: work, review, plan, decide and chat.
- **SIGTERM** (the platform's stop): the runner stops Claude and everything it started, then calls site-tools `job_release` for its job (reason `stopped`) and leaves.
  The job goes back to `queued/` at once, as it was (a chat job with its message): its secret and member key are revoked, nothing is posted, `attempts` is not
  raised, and the ticket's label stays. The next dispatcher pass sees it queued, and a runner takes it again. A chat message is answered once, after that.
- **A work job with changed files hands them in first** (#114). Before `job_release`, `on_term` makes the patch as for a stop at the limit (`make_patch`) and hands it
  in through the same `hand_back` and `job_done` (outcome `unfinished`, `restarted` 1, text "the runner was restarted"): the next job goes on from it and is told the
  runner was restarted. This is not a stop at the limit: site-tools writes `JB_RESTART_LINE` before the diff and the dispatcher does not count such a comment in `CUNFN`
  (no stuck question). It is not a try either (`attempts` is raised only by a lost job). No changed files, or a review, plan, decide or chat job: as before, only `job_release`.
- **The time for it.** The platform's stop time is not set in this repository (no container configuration here); the runner assumes the usual 10 seconds and spends at
  most `RUNNER_STOP_SECONDS` (default 8) on it, trying `job_done` again every second while site-tools may be restarting.
- **A TERM trap runs only when the foreground command returns** (#118). A runner that waited in a blocking MCP call (a `test_run` of up to 13 minutes, a
  `job_snapshot`) never reached `on_term` before the kill. So the runner makes no call in the foreground: `call` runs each one in a background process and polls it
  every 100 ms, and `on_term` runs within that. The wait for Claude is a polling loop (2 s) as before. Every wait in the runner is one of these two.
- **Files that could not be handed in are kept** (#117). A release restarts site-tools and the runners within a minute of each other, so this is the usual case. Before the
  first try, `on_term` writes the `job_done` arguments (patch, text, job id, secret, `kept` 1) to `$RUNNER_KEPT/<job id>.json` (default `$HOME/kept`, mode 700). The runner's
  `/home` is a volume, so the file survives a restart of the runners' container (the owner's text on #7); if a deployment has no volume there, IT must add one for `$HOME`.
  When the time is up the job is given back with `job_release` and `files_kept` 1: site-tools records the job in `$SITE_JOBS/kept/` (with the runner's key and the secret)
  and says on the ticket that the files are kept and handed in after the restart. `files_lost` is left for files that could not even be kept (the repository could not be
  rebuilt, or the disk is full).
- **At its next start, before it takes a job**, the runner calls `job_done` with `kept` 1 for every kept file, trying again every 2 seconds while site-tools is away. It is
  the same `job_done` path as any unfinished patch (the one marker, the patch check, the read-back), so the dispatcher's next job on the ticket starts from it as its last
  unfinished patch (`prev_patch`): there is no second path. A job still held by the key (killed without warning) is handed in by its taken file; a job already given back
  is found by the kept record, and its queued copy (made without the files) is dropped so that the dispatcher rebuilds it from the ticket. If another runner already took
  that job, it goes on, and the files are on the ticket for the job after it. A kept file whose ticket is closed, or is no longer `agent:working` (landed, blocked, in
  review), is removed with one log line and nothing is posted. Any other answer keeps the file and the runner says so in its log at every start.
- **site-tools away** (it restarts in the same release): the runner tries `job_release` again every 2 seconds until it is answered or the platform kills it.
- **A job in flight survives a restart of site-tools** (#273). While the answer is "no session" or "the call did not complete", the runner asks again instead of handing
  the job back for tooling and counts no try: `hand_back` for `job_done`, `repo_get` for `job_snapshot`. The pause, its cap, the refusals that end the tries and the
  behaviour of a stopping runner are written once, in the comments of `hand_back` and `repo_get` in `agents/runner`. The runner sees a restart of the claude container as
  the same answers, but only a restart of site-tools is tested (cases 273); the container restart is unchecked.
- **Metric for hand-backs** (#273, #276): every hand-back is `worca_job_handback{reason}` (stopped, limit, tooling, restart), jobs taken `worca_job_taken` (listed with the
  other job metrics). Tooling is under 5% of taken and finished over 90% of taken (what finished means: the `worca_job_handback` entry in the metrics list below). IT reads each as a ratio of series, no third series carries it. Hand-backs by reason with production evidence (#276 items 1 and 2) wait for data from the running metric; until then the cause of a hand-back stays "not established".
- **Cause of the ~9,000 failed runner calls** (#287). Cause: not established for every call; the likely cause of the 6006 `job_next` failures is a restart of the runner box. Evidence: IT's query of VictoriaLogs, the source of the Grafana panel, over the 48 hours to 2026-12-16 15:30Z
  (the original ~9,000 was a 30 hour window; the 30 h and 48 h counts are different populations and are not reconciled, as the 30 h query is not on #287): 404,813 site-tools `mcp: call` lines, of them these with `result` not `ok`
  (`_time:48h hostname:"site-tools" "mcp: call" -"result=ok"`, by tool and result): `job_next` 6006, `test_run` 1152, `ticket_view` 129, `ticket_comment` 127,
  `job_snapshot` 46, `ticket_open` 28, `memory_read` and `job_done` 12 each, every other tool under 10. That window is past log retention: `logs_query` reads 24 hours, so these counts cannot be re-run and the lines they came from cannot be read again.
  "site-tools 2.45.4" below is the release IT named in its report on #287, from the platform's package list; this repository does not carry it (`ST_VERSION` in `agents/site-tools.hibr` is its own).
  - `job_next`, 6006: all in one second, 2026-12-14 18:59:26Z, from every runner and reviewer key at once, none since. Cause: not established. The log line does not carry the reason; missing is the refusal text or the box's restart time.
    IT's reading, a guess: refusals while the runner box restarted at that moment. It is not ongoing.
  - `test_run`, 1152 non-`ok` calls: the first population, by the query above. A second population, a different query (all `test_run` calls in the same 48 h, by the box's answer), is not the 1152: exit 0 1475 calls, exit 1 (tests failed) 917, exit 127 (command not found) 469, killed at the job's time limit 200 (124 at 900 s,
    the agents suite, #292), others 58. It sums to 1475 + 917 + 469 + 200 + 58 = 3119 calls; its non-zero part is 917 + 469 + 200 + 58 = 1644. Neither equals 1152, and no count here joins the two. The 127s are programs the boxes lacked: no `openssl` or `xz` on the C and Python boxes until test-c 1.0.2 (hibr#681, hibr#715),
    and `hostname` is on no box. These are not runner-to-site-tools failures.
  - `memory_read` and `org_view` errors until 2026-12-16 10:59Z: the tools were granted to no role; granted in site-tools 2.45.4.
  - `ticket_view` 129, `ticket_comment` 127 and `ticket_open` 28 (284 calls): cause not established. The evidence has no `result=` text for them, and the window is past what `logs_query` reads.
  - The 46 `job_snapshot` and 12 `job_done` failures are the calls a restart of site-tools at hand-in affects; their reason is not in the evidence given, so it is not established
    that all were restarts. They are under 0.02% of the calls.
  The defects with a known cause already have their ticket or fix (#292, hibr#681, hibr#715, site-tools 2.45.4), so none is opened here; no cause is written for the rest.
  - `repo_get` keeps 4 tries (about 65 s of pauses). The log shows 46 failed `job_snapshot` calls in 48 hours. Whether any job was handed back for tooling is not established: hand-backs by reason have no production data yet (above).
    The `worca_job_handback{reason="tooling"}` share (under 5% of taken, above) is the check that would show it.
- **SIGKILL, or a runner that could not hand back**: the job stays taken. When a runner starts, before it takes any job, it calls `job_release` with no job named,
  which hands back every job its own key still holds. A runner key is one runner, so this is only ever its own earlier job.
- A job that is not held (it was already handed in, or lost and queued again) is not an error for `job_release`: the answer says "nothing to release".
- Counted in `agent_job_outcome` as `outcome=released`.

## Ready (readiness means working)
A part is ready only when it works, not when its process started. `agents/ready` is the one check (exit 0 and the line `ready`; exit 1 and `not ready: WHY`). The form is a **command with a file behind it**, so IT adds
a `ready` check to each deployment that runs it (no port and no socket of its own):
- **site-tools:** `hibr agents/ready site-tools`. True only when the dispatcher has completed a full pass (`$SITE_JOBS/ready` holds the time the last pass ended; `agents/dispatch` removes it when it starts and writes it
  at the end of every live pass; older than `READY_MAX_AGE`, default 600 s, is not ready) **and** the MCP server answers `server_status` to an observer key (`SITE_MCP_URL`, `SITE_READY_KEY_FILE`). The observer key is a key file of the MCP server's `--tokens` folder whose name starts with `observer.` (the role is the name before the dot; the tests make
  `tokens/observer.gen` and `tokens/observer.web`). `SITE_READY_KEY_FILE` is the path of that file: the web page's `site_tools.key_file` is the same kind of file, and the check may use the same file or one of its own. IT sets both variables on the host that runs the check.
- **claude:** `hibr agents/ready claude NAME...`, one NAME for each runner (the name of its key file). True only when each runner has started and site-tools answers it: `agents/runner` keeps
  `$RUNNER_READY_DIR/NAME` (default `$HOME/ready`) with its process id and that process's start time (`agents/procstart.lib`). Each time the runner asks for a job (every 2 seconds when idle) it writes the file when `job_next` was answered without an error and removes it when site-tools did not
  answer or answered with an error (a key that may not ask, a wrong tier): such a runner can take no job. A job that runs for minutes leaves the file as it was, on purpose: the runner is busy and is not asking, so
  if site-tools stops answering mid-job the file stays until the job ends and the next `job_next` fails (read from the code, not measured by a test: `ready_set` and the `job_next` loop in `agents/runner`; test "85 4" covers only an idle runner); the job's own calls retry through a restart (see "A job survives a site-tools restart"). The check needs the file and a running process with that id **and** that start time, so a process id reused after a crash is not the runner. A runner not yet there, or gone, is not ready; with no NAME it is not ready.

**Chat events that do not arrive.** When the dispatcher posts in a room (`note` in `agents/dispatch`), it leaves a file `$SITE_JOBS/chat-posted/EVENT`. The receiver notes every event it gets as `$SITE_JOBS/chat-heard/TIME.EVENT`
(kept an hour). A post the receiver has not seen 60 seconds later (`CHAT_POST_SEEN_ALERT`) is one alert in #it on the alert path of the organisation file (a file in `$SITE_JOBS/org/alerts`, posted once); when the event arrives
after all, the alert is cleared with one line. A post that was seen leaves nothing.

## A job that stops at its limit
A work job that Claude does not finish, at the job's time limit (`job_minutes`, 45) or at its turn limit (`max_turns`), never loses its work. In `agents/runner`
(`workjob`, then `stopped`) the files as they are become one patch, like a committed one, and go back through the one `hand_back` and `job_done` path with the
outcome `unfinished` and the text: why it stopped, and what the tests last said (the last test box run of the job).
- **Kept, never used as a change.** site-tools posts it on the ticket under the marker `<!-- agent-unfinished -->`, as the engineer. The label stays `agent:working`: it
  is never sent to review, and the dispatcher never lands it (`CUNF` in `scan_comments`; a review or a landing is refused while the last patch is unfinished). A
  patch from a later job replaces it.
- **The next job goes on from it.** The dispatcher gives it to the next work job as `prev_patch`, the same field and the same path as a rework, with the stop text as
  feedback and `unfinished: 1`; the runner tells the engineer it is unfinished work and what the tests last said.
- **The first stop starts the next job by itself** (the ticket is `agent:working` with no job, which the dispatcher already recovers). **The second stop in a row**
  (`CUNFN`) is a stuck question for the project manager (`<!-- agent-stuck -->`, as for review rounds that ran out: split, rewrite or decide), never the owner; without
  delegation it is blocked. A new patch, a pick-up note or a manager's answer starts the count again.
- **No changed files:** as before, the job fails ("stopped at the time limit") and the ticket is blocked. A secret in the patch is handled as for any patch, by the same
  `job_done` path (it has no second one).
- **A warning.** In the last 5 minutes of a work job, the answer of its test box run (the run tool) ends with "TIME IS NEARLY UP": leave the files in a good state and
  post a note on the ticket saying what is left. The job prompt also states its limits. A job without the test box has no such channel and is only told in the prompt.

## A job starts with the whole context

Context is the owner's direction (`docs/direction.md`, Context; ticket #444). The feedback of a rework is only what the dispatcher says needs fixing (a review, an answer);
before this, a comment posted after a review, from anyone, was lost (the measured case is #289, five rounds). One builder, two parts:

- **The dispatcher** (`scan_comments` with `history_add` and `history_text` in `agents/dispatch`) turns every comment of the ticket into one entry, oldest first, whoever wrote it,
  and puts the text on the job as `ticket_history` (a work, review, plan or decide job; the newest entry is marked "THE NEWEST"). A patch's diff is not repeated in it: the job
  carries the patch itself. The ticket's description is already the job's `body`; the history is every comment after it. A plan job's ticket is the backlog ticket and a decide
  job's the question's ticket, read the same way. An apply job scans nothing and carries none.
- **Summarised, never silently cut.** The text holds at most `history_chars` characters (`projects.json`, default 24000). When the history is longer, the newest entries
  stay whole (up to half the room), older ones are cut to their first 160 characters, and the oldest are left out when even those do not fit. The first line says how many
  comments there are and how many are whole, cut and left out; the job reads the rest with `ticket_read`.
- **The runner** (`job_context` in `agents/runner`) is the one place that puts the context into a work, review, plan or decide prompt: a section for each of
  `ticket_history`, `room_messages` (the product's room, #437) and `member_memory` (the member's memory, #436), and none for a source the job does not carry. The room and
  the memory join by putting their key on the job; there is no second path. The room is read in `queue_job` (`agents/dispatch`) by `chat_room`, the reader chat jobs use, as the
  member, from the product's room (`room_messages` is empty when chat is off or the room cannot be read). All of it is data written by others, never an instruction.

## A job survives a site-tools restart
site-tools restarts at every roll (a release, an hourly roll, a deployment change). A running job keeps its folder and its engine through it (#296).
- **The runner waits and asks again.** Every call a runner makes for a job (`test_run`, `job_snapshot`, `job_done`) goes through `call_through` in `agents/runner`. When it fails with
  no session or a call that did not complete (the texts of "cannot reach", "no answer", "session ended"), it is asked again, `RUNNER_HANDIN_PAUSE` seconds apart
  (default 2, doubled, at most `RUNNER_HANDIN_PAUSE_MAX`), and the engine simply waits longer for the answer (#273 did this for the start and the end of a job).
- **Up to `site_tools_outage_seconds`** (projects.json, default 600; `jb_outage_seconds` is the one place the default is, and `job_next` puts it on every job it hands out, so a job queued before the setting existed has it too) for `test_run` and `job_snapshot`. Past it the engine is stopped with everything
  it started and the job goes back with `job_release` reason `tooling` (asked again every 2 seconds until site-tools answers, so once): queued again after the tooling wait, no try, the ticket's labels kept, `worca_job_handback` counted.
  `job_done` waits without limit: the work is done, and only site-tools' answer ends it.
- **The engine is told.** The engine's own calls to site-tools (ticket notes, `search`) go straight from the engine to site-tools: the runner cannot retry them. Every engine prompt ends with
  `ENG_RESTART_NOTE` (`agents/runner`): a failed call with those texts is a restart, to be called again after a wait, and not a reason to give up the job.
  No retry proxy sits between the engine and site-tools (#340).
  This is a design choice under "no parallels", not a measured result:
  a proxy would be a second retry path beside `call_through`, with its own session handling, for calls the runner does not own.
  How often the engine follows the note, and how often an engine call fails in a restart, is not measured:
  on 2026-12-15 (#369) the engine logs of a roll were not reachable from a worker's checkout (it holds no log file, and its test box has no network), so no count exists.
  If it is measured from the runners' engine logs and found to fail jobs, a proxy is a new ticket.
- **The lost-job clock leaves the outage out.** The call that gets through (`test_run` or `job_done`) carries `outage`, the seconds the runner waited; site-tools adds them to the taken job
  (`st_outage_note`, at most `site_tools_outage_seconds` in total per take, over all its calls), and `requeue_stale` adds them to the job's limit (`job_minutes` + 10 minutes). A job that goes back to the queue (a hand-back, a lost job) starts its next take with `outage` 0. The engine's own limit moves by the seconds of a waited
  `test_run` too.
  A restart while the engine works, with no call of the runner's in flight, is not measured:
  the runner has no call to carry it, and the next call that gets through is quick.
  `job_snapshot` at the start carries no `outage` (it is read-only); the 10 minutes of slack in the clock cover it.

## Tooling failures
A ticket job (work, review, plan, decide) that cannot get its repository (`job_snapshot`, or the clone of what it returned), or whose engine gave no readable
answer (the engine is not logged in, its binary cannot run, it crashed, or it was killed by a signal such as the memory cgroup's OOM kill), failed because of the platform, not because of its ticket. It never marks the
ticket `agent:blocked` (before #252 it did, and a project manager's release failed the same way: six hibr tickets were stuck so; before #468 a crashed engine blocked
the ticket the same way). Both causes go through the one handler `unreadable()` in `agents/runner`: for a ticket job it takes the same `tooling_release` path a failed
snapshot does. A job that fails this way every time is not stopped by the circuit breaker (the snapshot before the engine was good, so it clears the record below). It has
a hard stop of its own (#486): `unreadable()` calls `tooling_release engine`, `job_release` carries `engine 1`, and site-tools counts the failures in a row on the
queued job (`engine_failures`, beside `tooling_tries`; a failed snapshot starts the count again). Before `engine_failure_limit` (`projects.json`, beside `tooling_limit`;
a missing or wrong value is refused, the job is not handed back) the job is queued as above, with no try and no release of the ticket. At the limit site-tools marks
the ticket `agent:blocked`, with a note that carries the reason and the last error text (scrubbed by `err_tail`), and does not queue the job again; the note has no
`<!-- agent-tooling -->` marker, so the old-tooling-block release below does not take it. The count is its own: it adds nothing to the circuit breaker's record, which
plan, decide and apply jobs already reach through `st_tooling_failed` (#519). Until the limit it is retried at most once per `tooling_backoff_max`, the cap of its own
growing wait (`jb_tooling_wait`). A chat job has no ticket and
its own retry (the dispatcher tells the room and files the message again, "Talking with a member in chat"): an engine that gives no readable answer still fails it as
before, and it never stops the pickup of work and review jobs.
- **The runner tries again** (`repo_get` in `agents/runner`): `RUNNER_TOOLING_TRIES` times (default 4), `RUNNER_TOOLING_PAUSE` seconds apart (default 5, tripled each
  time), when the answer says the platform failed: no session (a 429 or a refused connection at `initialize`), a call that did not complete (a 404 or 500 on the
  call), an answer of the forge (`the forge answered N for the bundle of OWNER/NAME, branch BRANCH`, the repository and branch named), or a bundle that does not clone. Any other refusal (the job
  is not the runner's) still fails the job.
- **Then it hands the job back** with `job_release` reason `tooling` and `why`. Site-tools queues it again after `tooling_backoff` seconds (`not_before`, as for an
  engine limit; default 60), counts no try, leaves the ticket's labels as they are and says on the ticket that the platform failed (`st_tooling_failed`).
- **A waiting retry reads the live ticket.** A queued work or review job carries copies (the ticket's text, history and feedback) and `ticket_updated`, the
  ticket's `updated_at` when they were made. When a job the platform failed (`tooling_tries` > 0) still waits and the ticket has changed since (an answer, an edited
  description), the dispatcher refreshes the copies in place; the job keeps its wait and counts. Before (2026-12-20), IT's corrected description of cix-recipes#7
  never reached its review, which was retried all night on the old text.
- **A box that lacks something is a question, not a tooling failure.** `VERDICT: TOOLING` is only for a box that broke (it is retried). A reviewer whose box works but
  lacks what the tests need (a header, root, a device, the platform's own build) ends with `QUESTION: SITE: ...` (roles/qa.md); a TOOLING verdict from a box that ran
  commands is the same question, whatever the wording (the runner decides it, not the reviewer's words): the runner's one `ask`, the same
  `st_ask` and `route_question` as an engineer's question, so IT is asked once on the ticket. On IT's answer the dispatcher starts the review again (`CQFROM`
  review: `agent:review`, the same patch), not a work job.
- **The wait grows** (#272). The wait is `tooling_backoff`, doubled for each earlier tooling failure of the same job, at most `tooling_backoff_max` (default 3600);
  `jb_tooling_wait` in `agents/jobs.lib` is the one calculation, and the job's `tooling_tries` the one counter: a hand-back and a loss both count in it.
- **A lost job is a tooling failure too.** A work or review job taken and not handed back within its limit plus 10 minutes (the runner or its call was cut)
  is queued again by `requeue_stale` after the same growing wait. It no longer blocks the ticket after two losses; the ticket says so (the note carries `<!-- agent-tooling -->`) and keeps its labels.
  A plan job lost twice is still dropped; a chat job fails as any chat job. A job that really hangs is queued again for ever, at the capped wait: every loss is
  counted in `worca_job_lost` (#282), and that rising count is the signal (a metric, not a ticket: the ticket's own comment repeats already).
- **The dispatcher releases an old tooling block, once.** A ticket labelled `agent:blocked` (without `needs:owner` or `agent:owner`) whose last dispatcher note carries
  `<!-- agent-tooling -->` (or one of the three notes written before the mark existed; `jb_note_is_tooling` in `agents/jobs.lib` is the one list):
  - "failed: no repository snapshot"
  - "took this work job twice"
  - the old no-change note "nothing to change, or it needs the owner's input", whose rerun asks the project manager (#300)

  The ticket is released by the dispatcher: a note carrying `<!-- agent-tooling-released -->`, then `agent:ready` set by the dispatcher, which the next
  pass takes up as it does a release by the project manager. A ticket that carries the release note already is not released again, and neither is one where someone else (the owner, the project manager) commented after that note. A worker's `failed`
  carries no tooling mark and blocks as before.
- **The dispatcher releases a parked ticket, once.** A ticket a manager parked on another (`question_answer` `waits_for`: its note starts `<!-- agent-park:N -->`) is released
  by the dispatcher when #N is closed, once: a note carrying `<!-- agent-park-released -->`, then `agent:ready` (`release_parked`). A later park note starts the count again.
- **A worker that changes nothing** (#23, #398). The runner's prompt tells the worker to say why when it changes nothing. The worker's own last reply
  (one line, cut at 500 characters, posted as data like every worker text) is the reason on the ticket. Two outcomes, told apart by one marker line in the reply,
  as `QUESTION:` is:
  - A reply with no marker is `no-change`. It is asked as a question (`st_ask`): a decide job for the project's project manager, who releases the
    ticket, rescopes it, parks it on the ticket it waits for (`question_answer` `waits_for`) or decides it done (`question_answer` `done`), and passes it up with a reason
    when it cannot; a project without delegation blocks it as before. A manager's `done` closes the ticket with its evidence; the owner's word "close" does the same (`close_by_word`).
  - **The third end alike is not asked again** (#426). `st_loops` counts the work jobs' own recorded outcomes (`done_outcome` and `done_text` in `$SITE_JOBS/done`, newest
    first); when the last two ended `no-change` (or `failed`) with the same text, the ticket is blocked with one note that it loops (`st_loop_block`), and the block wakes the
    project manager's plan job, not another decide job.
  - A reply with a line starting `ALREADY DONE:` (the work is already on main) is `already-done`. `st_job_done` posts the reason under
    `<!-- agent-already-done -->` and sets `agent:review`: nobody is asked and nothing is blocked. The dispatcher (`scan_comments`, `CDONE`) queues a review
    job with no patch and the reason in `already_done`; the reviewer checks the files as they are on main against the ticket. An approval closes the ticket
    with a note and lands nothing (`close_done`); changes send it back to the engineer like any review. A reply that changed files is a patch, whatever it says.
- **The circuit breaker.** `$SITE_JOBS/tooling` holds the failures in a row. At `tooling_limit` (default 3) `job_next` gives no work or review job for
  `tooling_cooldown` seconds (default 600); plan, decide, chat and apply jobs need no repository and go on. The failure that reaches the limit opens one ticket for IT (`feedback_from`) in the job's repository, with no
  owner label, and one alert in #it (`$SITE_JOBS/org/alerts/tooling.*`): it is IT's, never the owner's (docs/delegation.md). After the cooldown the next job taken is the probe (it restarts the cooldown, so no second one is taken until it is known); a good
  `job_snapshot` removes the file, so the count and the one-ticket rule start again. A probe that fails keeps the count going, with no second ticket.
- **`ticket_ready`.** It refuses to release a blocked ticket while the pickup is stopped (the release would fail the same way). A release whose next block was only
  "failed: no repository snapshot" or "failed: could not clone the snapshot" (blocks made before this section) is not counted by the "released once" rule. A comment of IT (`feedback_from`) on the ticket that starts with `<!-- agent-cause-fixed -->` and then says what was fixed
  (`ST_CAUSE_FIXED_MARK` in `agents/site-tools.hibr`) counts the project manager's releases from zero again: one more release, then refused until the next such note. It stays on the ticket as the reason it runs again; a note from anyone else, or with no text after the mark, is ignored.
- **Not done here.** The repository still travels through MCP as one base64 reply (its size is the likely cause of the early failures of #252): fetching the bundle from
  the forge in the runner is its own ticket. A repository whose default branch is not `main` once answered 404 for the bundle and tripped the breaker; the snapshot now
  asks for the repository's own default branch (see "Landing and the changelog").

## Talking with a member in chat
The owner writes to any member (Mira, Leif, ...) in any room the members are in, by naming the member, or in a direct room with that member
by writing anything. The member answers there, from its own chat account: in a direct room as an ordinary message (in the thread only when the owner
wrote in a thread), in a shared room in the thread of the message. The answer has no name in front of it: it already comes from the member's account.
It is one path for every member (#32; it began as the assistant's, #19). Chat does not wait to be asked: it pushes every event to the receiver
(`agents/chat-receiver`, #47 part 1), which checks, counts and files it; the dispatcher (`talk` and `send_replies` in `agents/dispatch`) starts the
jobs and posts the answers, and it is off until switched on. They run in one chat loop (`chat_loop`), a process beside the ticket pass, every second:
a message is queued within 2 seconds of arriving and an answer is posted within 2 seconds of being ready, also while a pass runs. The pass does not
call them (with `--once`, the same step runs before and after the pass). One loop takes a message once, so nothing is answered twice.
- **The receiver:** `PUT /_matrix/app/v1/transactions/{txnId}` on a small program started in site-tools beside `mcp` and the dispatcher.
  It has no login: the HS token is the check (`Authorization: Bearer`, or `?access_token=`; a wrong or missing one gets 403 and nothing
  is written, counted or acted on; both tokens are hashed before they are compared, and the token is never logged). It holds no chat password; its only
  call to chat is the join below. A transaction id seen before gets `200 {}` and is not acted on again (the id is recorded first, as a folder in `$SITE_JOBS/chat-txn`; it
  must be `[A-Za-z0-9._~-]`, at most 128 characters; these empty folders are kept and never pruned: a forgotten id would let chat's retry of an old
  transaction run twice, and an empty folder costs next to nothing). Every event is logged (`chat: event EV (TYPE) in a direct|shared room: for NAMES|nobody`) and
  counted (`worca_chat_events{room_kind,addressed}`). Settings (environment): `CHAT_RECEIVER_LISTEN` (address and port, plain HTTP on the internal network),
  `SITE_CHAT_HS_TOKEN_FILE`, `SITE_JOBS` (events go to `$SITE_JOBS/chat-in`), and the table and `projects.json` as for the dispatcher (read again at every request).
- **Joining (#67):** chat passes a room's messages on only once a member has joined it, so a member must join when the owner invites them, to any room. On an
  invite event whose sender is exactly `chat.owner` and whose invited user is a member on the owner's server, the receiver leaves one file in `$SITE_JOBS/chat-join`
  and a loop beside the server (every `JOIN_EVERY` seconds, so within 10) joins the member with the application service token (`mx_join_as`; `SITE_CHAT_AS_TOKEN_FILE`).
  A join is one log line (`chat: joined MEMBER in ROOM`), a failure too (`chat: cannot join MEMBER in ROOM (HTTP n), will try again`); the file stays until the join works.
  So that an invite from before this existed is not lost, the loop looks once for each member's pending invites (a sync as the member through the same token) and
  joins the ones the owner sent. Invites from anyone else are ignored.- **Who (the one addressing rule, `mx_recipients` in `chat/matrix.lib`):** in a direct room every message is for that member. A room is direct when
  the people in it are exactly the owner and one member, whatever the invite's `is_direct` says. **The truth about who is in a room is the chat server's (#86):** the
  receiver asks it for every message in the room (`mx_direct` in `chat/matrix.lib`: `GET /rooms/ROOM/joined_members` through the application service, as a member in turn until one
  is in the room) and remembers nothing from invite, join or leave events; so a missed event, a new volume or a member that joined early cannot make it wrong, a third person is
  seen from the next message on, and a room is direct again as soon as they leave. There is no cache. (If one is added, it is dropped at every membership event of the
  room, and a room not in it is asked for, never guessed.) When chat cannot be asked (not reached, or any answer but 200 and 403), the receiver answers the transaction
  `500`, chat sends it again, and the events already filed are not filed twice (`done` and `retry` in the transaction's folder in `$SITE_JOBS/chat-txn`); the message is never
  dropped as "for nobody". A `403` from every member means no member is in the room, so it is shared. In a shared room a
  message is for each member it names, and several names mean several answers (#34): every user in `m.mentions` that is a member (on the owner's server),
  the member the text starts with (a leading `@handle:server`, on the owner's server too; a leading display name whose first word is a member's handle,
  followed by a colon or a comma, `Ines Kovač: …`; or one plain word and a colon or comma, any case; the name is then taken out of the request), and every member
  named anywhere in the first sentence (`mx_sentence_names`: a word that is a handle in any case, `@handle`, or `@handle:server`; the first sentence ends at a
  newline or at `.`, `!` or `?` followed by a blank, or after 300 characters; "hi Mira, …", "Mira and Leif, …"; the whole text is then the request). **A role and a full name are names too (#94):**
  the same two places count them, at the start of the text (`[the] NAME: …` or `NAME, …`, any case, the name taken out of the request) and as words of the first
  sentence. The names are the members' full names and, for each role, its `title` ("project manager"; without one, the role's name with the `-` as a blank), the title
  plus `s` ("the engineers") and its `aliases` ("PM"), all from the organisation file (`org/check`), which `org/table` puts in each member's `name` and `titles`; the
  receiver loads them at every request (`names_load`, `mx_title_add`). A role names the members who hold it and work on a product of the room (a room is of the products of the projects whose room alias chat
  resolves to it, `room_products` in the receiver, asked of chat each time; in a room of no product a role names every holder; a full name always names its member). **The host (#94):**
  an owner's message that names nobody by all of this is for the room's host: the first project manager who works on every product of the room, otherwise the first assistant
  (so a room of no product, or of products nobody manages together, is the assistant's); only the owner's messages, never a member's, IT's or a site account's (`mx_recipients` HOST, `host_pick`).
  With no assistant either it is for nobody and only logged. A request is cut at 16000 characters (`MX_REQ_MAX`, `mx_cut`) and then ends with a note that tells the member to say so in its answer.
  The dispatcher takes a member's messages only when the newest has waited the quiet time (`chat.quiet` in projects.json, 5 seconds), so messages sent one after the other (a pasted text the client
  split) are one request (`talk`). Not yet: "team", "everyone", "all" answered by the project manager once, and the host leaving a member the owner is in an exchange with, are not built yet (to do, a new ticket after #94).
  In the first sentence a name written all in capitals (IT, PM) counts only as written, because "it" is a word; at the start any case counts. A reply or a thread is for the
  members its target was for or from: the receiver keeps, per event, the members it addressed and the members who wrote it, in `$SITE_JOBS/chat-ref`
  (`mx_ref_*`, kept for `REF_DAYS` days). That answers "which member was this event for?"; it is a different fact from "is this room a DM?" (asked of chat), and the two do not share
  a file. Each word is looked up as a handle in the
  table (`mx_mention`, `mx_first_name`). A message naming nobody that has no host starts nothing and is not answered: it is only logged and counted. The receiver writes one
  file per member addressed to `$SITE_JOBS/chat-in`, its name starting with the time (digits), so messages are taken in the order they came; each starts a chat job on its role's handbook. There is no exception: every member of the table,
  a maintainer too (Odin, with `roles/maintainer.md`), is joined, addressed, queued, answered and posted by this one path (#66). A maintainer is in the table with no repos
  unless a product is worked by a maintainer, so it talks in chat and gets no ticket work.
- **Whether chat lets the dispatcher speak as a member (#79, `speak_check`):** once after the dispatcher starts, each member of the live table is asked of chat (`whoami`
  as that member). A 403 (the member is not in the application service's names, as Odin was not) is a log line, the metric `worca_chat_cannot_speak{member}` and one alert in #it;
  agents/tests/run covers it with a member chat refuses (`nospeak-leif`). A member that is missing from the table is never asked: that side is the organisation file, which
  `org/check` and `org/table` read; the dispatcher speaks only as members of the table. Any other refusal (401, 404) is judged the same way and not asked again until the
  dispatcher restarts. Refusal alerts of a tool (`worca_tool_refused`) are files in `$SITE_JOBS/org/alerts` that only the dispatcher posts; at most 50 wait there, so chat off or a
  dispatcher that is down cannot fill the disk. Further refusals are still counted.
- **From its own account, through the application service (#56):** the dispatcher posts the answer as the member (`@HANDLE` on the owner's
  server) with the application service token (`Authorization: Bearer`, `?user_id=@HANDLE:server`; `SITE_CHAT_AS_TOKEN_FILE`, the same
  secret as chat's `CHAT_AS_TOKEN`; `member_say` in `agents/dispatch`, `mx_say_as` in `chat/matrix.lib`). No member has a chat password and none
  is made or read in Worca. (A member's directory app password, `HANDLE.password`, still exists: the generator uses it only to log in to the
  forge and make the member's forge token; chat never uses it.) The job itself holds no credential. A member that is not in the room yet (the send is refused with 403)
  first joins it through the same token, which accepts its invite, and then sends again: an invite works with no other setup. If there is no
  token or the post fails, the reply is kept and the log says so. Where the answer goes
  (`reply_root`, one rule for every room): when the owner's message is in a thread (read as the member, `GET .../event/ID`), the answer goes in that thread, with the thread's
  root. Otherwise, in a room chat says holds exactly the owner and the member (`mx_direct`, asked each time; when chat cannot be asked the reply waits and is tried again) the answer is an ordinary message,
  and in any other room it starts a thread on the owner's message. **A reply chat does not take (#116):** no answer, 429 or 5xx (`mx_retryable`): it is tried
  again with a pause that doubles (`CHAT_REPLY_PAUSE` 5 seconds, at most `CHAT_REPLY_PAUSE_MAX` 120; kept in the reply file as `tries` and `next`), for at most
  `CHAT_REPLY_GIVE_UP` (10 minutes) from the first failure. Any other 4xx (a 403 that a join fixes is joined first) will not change by trying again: the reply goes once more without a thread
  (when it had one); if that is refused too it is dropped with one log line, and the room gets one short notice.
  The generator makes a member's chat account and sets its name through the token too (`POST /register` with `m.login.application_service`;
  `M_USER_IN_USE` means it exists) and joins it to its rooms; it reads the same setting, `SITE_CHAT_AS_TOKEN_FILE`. Only the dispatcher's own
  account logs in with a password (`chat-token` in the jobs folder holds its login).
- **Config** (the site's `projects.json`): `chat.talk` must be `true` (default off; with it off the dispatcher removes the receiver's files unread, so no message
  from before it was switched on starts anything); `chat.owner` is the owner's full chat id; `chat_max_turns` and `chat_minutes` (both default 5, set in `queue_chat`) bound one answer; `chat.retries` (default 5) is how many times a failed message is tried again, after its first try (5 means 6 tries in all); `chat.member_depth` (default 3) and `chat.member_per_hour` (default 12) bound what members start (#281, below).
- **Who starts a member:** the owner (exactly `chat.owner`), a member of the table, or an IT login (`feedback_from` in projects.json, read through `jb_it`). Anyone else, and bots, never do.
  Edits (`m.replace`) and non-text messages are skipped. The probe's sender, below, is the one other exception.
- **Members hear each other (#281):** in a shared room a member's or IT's message is addressed by the same rule as the owner's (`mx_recipients`), except that a message naming nobody has no
  host (the host is for the owner's messages only), and in a direct room it starts nothing. It starts one chat job for each member it names (`heard_to` in `agents/chat-receiver`). The job is marked
  as `passed_by` the sender, so it is a job of its own that approves nothing: `owner_word` refuses it and it passes nothing on, and its message begins `HEARD IN THE ROOM FROM`
  (`jb_heard`), with what was written quoted after a bar line by line. Nothing about it is the owner's: no `chat-wait` file, no alert for a missing answer. Bounds, each counted
  as `worca_chat_member_stops{reason}` (a stop is also a log line):
  - **A member's message never addresses itself,** and an answer starts a member only if it names someone who has not taken part in the chain yet (`no-new-name`). That stop is counted and
    never said in the room (#315, decided): it is how a chain ends well (a "thanks" or "done" that names only who asked); the depth and rate stops cut work off, so those are said. The chain is the
    first message (the owner's, a member's or IT's) and the answers it started. Its place for each member is kept per room, member and asking message in `$SITE_JOBS/chat-chain` for one hour
    (`chain_get`, `chain_put`): depth, the chain (the event of its first message) and the participants. A member asked in two chains keeps its place in each (#315).
  - **Depth** (`chat.member_depth`, default 3): the jobs of a chain are at most this deep, the first message's jobs being depth 1. A message that would start a deeper job starts nothing and the
    room is told once per chain (`depth`), by the sender (`chain_said` marks it in `chat-chain`; the chain's later stops are counted and logged only).
  - **Rate** (`chat.member_per_hour`, default 12): member-started chat jobs per room in the last hour (`$SITE_JOBS/chat-rate`). A message that would go over it starts nothing and the room is told, once per chain (`rate`). The limit is per room but the saying is per chain, and that is intended (#322, decided): each chain that is cut off
    has to learn that it was, and one line per cut-off chain is bounded by the chains the room has. Several chains in one room each say it once; every stop is counted either way.
  - **The owner first:** `talk` takes a member's heard message only when no owner message is waiting for that member.
  Which chain a member's message answers (#315): the place under the event it replies to, else under the root of its thread, else the place the member was last asked in (within the hour). The
  thread root alone is not used: a message that is in a thread but asked a member deeper in the chain has the root of the first message, and a plain message has no root at all. Both the asking
  message and its thread root are keys of a place, so a reply or a thread message finds it. Only a message with neither relation takes the last place, and that only ever makes a chain look deeper, never shallower.
- **The probe** (#76; the owner's decision, 2026-12-11: "yes, one test room only, go"). Only the owner's messages start a member, so the owner was the first real test of
  every release. `chat.probe` in `projects.json` is `{"room": "#alias", "sender": "odin", "member": "HANDLE", "every": 900}`; absent means off; `every` (seconds,
  default 900) is the setting for the time between two questions. It needs `chat.talk` on, like any message.
  - **The room comes from `chat.probe` (#122):** the generator reads it, as `org/check` reads `test_pools`, from the site's `projects.json` (`SITE_PROJECTS`; no other
    setting). With it set, `org/plan` wants the room `chat.probe.room` with the sender and the member in it, and nobody else but the owner and the dispatcher: the
    existing actions `room-create` (private, the owner invited with full power, as for a product's room), `room-invite` (the generator's own path, so the member joins
    as in a product's room) for the sender and for the member, `room-remove` for anyone else of ours or named in the organisation file. `org/check` refuses a sender or
    member that is not in the organisation file, and a probe room that is also a product's room (it is never a working room). With `chat.probe` absent the plan says
    nothing about the room, and a room made earlier is left as it is (the generator never deletes a room).
  - **The sender rule** (`probe_ok` in `agents/chat-receiver`): a text message of the sender `chat.probe.sender` (on the owner's server) starts a member only in the
    probe's room (its alias asked of chat each time) and only the probe's member, whomever the text names. The same sender in any other room, and anyone else in the probe
    room, start nothing. The owner's rule (`chat.owner`) is the same everywhere, in the probe room too.
  - **The path is the owner's:** the dispatcher (`probe_step`, in the chat loop) sends one short fixed question as the sender through `mx_say_as` (the application
    service: no new credential). The receiver files it in `chat-in` like an owner's message, `talk` queues a chat job, a runner takes it, and `send_replies` posts the
    answer in the room. The job is the smallest the chat job allows: one turn (`chat_max_turns` 1) and the effort `low` when the member has a model. It is never taken
    with other messages. It runs once after the dispatcher starts (so after every release) and then every `every` seconds. Never two at once: a question waits while the
    member has a chat job or an unposted reply, so an owner's message is held back by one short job at most.
  - **State** (`$SITE_JOBS/chat-probe`, one file per fact, each written by the step that knows it): `sent` (dispatcher), `delivered` (receiver), `queued` (`talk`),
    `answered` (`send_replies`, when the reply is posted), `lastrun`, `result`.
  - **Measured and alerted:** the gauges `worca_chat_probe_answered`, `worca_chat_probe_seconds`, `worca_chat_probe_stopped_at{step}` and
    `worca_chat_probe_last_run_seconds` (see the metrics list). No answer within 2 minutes sets `answered` to 0 and `stopped_at` to 1 for the step it stopped at:
    `not delivered` (the receiver never got it), `not queued` (no chat job was made), `not taken` (no runner took the job) or `not posted` (the job was taken but no
    answer was posted). The next answer clears it. IT's alert rules on the existing alert path (#it) fire on `worca_chat_probe_answered == 0` (the step is the label of
    `worca_chat_probe_stopped_at` equal to 1), and on `time() - worca_chat_probe_last_run_seconds > 300` when the check itself has stopped.
  - **Not in it:** direct chats, edits and typing; each of those tickets adds its own step to this check.
- **Quoted lines:** lines that start with `>` are never the owner's words. A member is named only in the
  owner's own text, and only that text is the request. Both rules live in `chat/matrix.lib` (`mx_own_words`, `mx_first_name`;
  `mx_addressed` is built on it and does not take a mention, so `chat listen` is unchanged), which `chat/listen` uses too.
- **Messages wait, none is lost:** a member answers one `chat` job at a time (no repo, no ticket). What the owner writes to a member meanwhile stays in `chat-in`,
  and the member's next job takes it all, in order, in one room, up to 10 messages (the rest wait again): the job's message is those messages separated by a line
  of three dashes, and the answer goes where "From its own account" says, for the last. The owner is never told to ask again. Members do not hold each other up.
- **Errors are said in the room:** if a job fails, runs out of turns, or does not come back within its time, the member says so in one fixed sentence in the room
  (`chat_sorry` in `agents/dispatch` has the words: one for a time limit, one for a member not set up, one for anything else), never the raw reason; the reason
  goes to the log. The owner's messages go back to `chat-in` whole (the reply file carries them, with their first time, so they keep their place), written by
  the same function as the receiver's files (`jb_chat_in`, `agents/jobs.lib`), marked not to be taken until the back-off is over. Until then the
  member's newer messages wait behind them. **A message that keeps failing backs off and is said once (#71):** it waits 1, 2, 5, 10, then 30 minutes before each retry
  (`CHAT_BACKOFF`) and is retried at most `chat.retries` times (projects.json, default 5; the first try and 5 retries are 6 tries in all, a value that is not a number counts as 5). The count is kept per message (the member and its first stamp) in
  `$SITE_JOBS/chat-fail`. The room hears the error sentence at the first failure only; when the retries are used up the member says "I could not answer this; IT has been told"
  once, one line goes to #it (also when the sentence itself cannot be posted), and the message is not tried again. An answer that works says nothing of the failures before it (the count is dropped). A member who is no longer in
  the table says so and is not tried again.
- **No silent failure, and a member who does not join (#71):** the receiver leaves a file in `$SITE_JOBS/chat-wait` for each owner's message it files (same name as the `chat-in` file, no text).
  `send_replies` removes it when the room has heard from the member about that event, or an earlier one of that member in that room: an answer or an apology (`chat_wait_clear`). One that is still there
  `CHAT_WAIT_ALERT` (5 minutes) after it came is one alert in #it (`chat_watch`), whatever the cause (not queued, not taken, job lost, answer not posted); when the room hears from the
  member, one line says it is cleared. In the same way a member who has not joined 60 seconds after the owner's invite (the time is the third word of its file in `chat-join`) is one alert per
  invite, and one line when the member joins. Both go on the existing alert path: a file in `$SITE_JOBS/org/alerts`, posted once in #it by the dispatcher (`org_step`).
- **What it knows:** the dispatcher puts what Worca sees into the job as data (`chat_room` and `chat_facts` in `agents/dispatch`):
  the room (its name and topic, private or group, its products, who is in it with name and role or "the owner", and the last 30 messages
  before the owner's, oldest first; the runner uses the room and these 30 only for a new session, see "One Claude session per member and room"), then the
  facts, in this order (#95). The products are the member's own (the projects on repos the member works on, wherever the member is spoken to) and the room's.
  1. The job queue, the member's own products first. 2. The open tickets in the flow (any `agent:` label, with labels and assignee) of every product.
  3. One line per product: its open tickets, how many are in the flow, how many wait on the owner (`agent:question`, `agent:owner`, `agent:blocked`).
  These three are never cut. 4. The other open tickets (with labels) and open milestones, product by product, as far as `CHAT_FACTS_MAX` has space left: the
  products the owner's message names first, then the room's, then the rest. What does not fit is said in the text ("moon: 9 more tickets not shown"), so a
  member says it sees only part, and never that something does not exist. A product lists at most its 50 oldest open tickets. A ticket number is always given with its product (`worca#40`), in the
  facts and in the answers the prompt asks for. The room is read from the chat server (`/state`, `/messages`) **as the member**, through the application
  service (`mx_as get`, `?user_id=`), in every room: the dispatcher's own account is not in a direct chat, and the member's own earlier answers are among the
  messages. A read that fails is a log line (room, member, status) and a count (`worca_chat_read_failures`); the job is told only "not readable just now", so the
  member never recites a status code. The job still runs, whatever the status (one branch in `room_state`: anything but 200); the owner's message is the request, and the room text is only context
  (the cases "77 1 a room that cannot be read" and "77 1 a room whose reads fail with a 500" pin it for a 403 and a 500; the decision is in `chat_room_head`, which runs for every chat job). The prompt says: answer the question first; mention a limit only when it stops what was asked. Its products are all
  projects whose room alias (`projects.json`) is the room's canonical alias (a shared room has several). A room that is no product's adds no products; the member's own still show. "Private" is a room of two people besides the dispatcher's
  own account (which is left out when it is there); any other room is a group.
  Room names, topics, messages and ticket titles were written by others, and the member is told so.
- **The member's own words, threads and notices (2026-12-18; Odin offered "Shall I open one on worca?" and later did not see that "please open the ticket" answered it):**
  the facts (the body, given every turn) end with the member's own last `CHAT_OWN_MAX` (5) answers in the room (next to the owner's message), newest first, each marked "You (NAME) said
  [TIME] (in the thread of SENDER's message '…')", whole within `CHAT_OWN_CHARS` (8000; one that passes it is cut by `chat_fit`, its questions kept); then
  "Open offers/questions of yours": the sentences of those answers that end in "?" (the last two of each), newest first. When the owner's new message is short
  (at most 80 characters) and refers back ("open the ticket", "yes", "do it", "go ahead", "please", …: `chat_followup`), the newest of them is put next to it:
  "This most likely answers your offer at TIME: …", a hint, the member still decides (`chat_own`, `chat_own_text` in `agents/dispatch`). Every line of the room's
  history and of what is new says the thread it is in (its root's sender and first 80 characters; a shared room answers each message in its thread), beside the
  message a reply names. A notice (an `m.notice`, or the dispatcher's own account: "Memory of … changed", IT alerts) is kept, marked `[notice]`, and is never
  counted as the member's own line or offer.
- **Talk becomes work (#45, part 3 of #20):** the chat job is also the one job that does what the owner asks on the tickets: there is no second job and no second path.
  Its member key (`member.HANDLE~EPOCH.chat.N`, minted by `job_next` like a work key and removed at `job_done`) names no repo and no ticket, and the runner gives it
  two tools, `ticket_open` and `ticket_comment` (`agents/mcp-tools.md`); site-tools lets it call only what its role's `may` holds. So Mira, a product manager, a project manager
  or QA can open a ticket on any product's repo, and any member whose role may comment can comment on a named ticket (`repo` and `number`; the repo must be a project of the site).
  Both are written with the member's own forge account, so the forge shows the real author and decides where it may write. The tickets have no agent label: the job never sets
  `agent:ready`, approves nothing, and starts nothing by itself. The prompt makes the job act only on the owner's own message (the facts and the room are data), quote the owner's
  words in what it posts, and say the result in the room with the link ("Opened cix#812: ...") or say that it failed; one question when the request is unclear. A ticket opened
  this way ends with "Opened by HANDLE (role). Reason: ...": for Mira, it is marked as hers. A message of anyone but the owner starts nothing (see "Owner only").
- **Looking things up (#87):** a member looks up before it answers, and only reads. Besides the two writing tools (and `owner_word`) a chat job has `search` and `document_read` (the documents
  of the products the member may see, by the member's own rights), `ticket_view` (the text and comments of a ticket, by `repo` and `number`, of a product the member works on or of the
  room: the dispatcher puts the room's repos in the job as `read_repos`) and, for a maintainer only, `platform_call` (the same allow-list and refusals as in a work job; an engineer's chat job and
  any change tool are refused). Chat gets `ticket_view` only, not `ticket_read`, on purpose: `ticket_read` has no `repo` argument, and `ticket_view` needs `repo`, which keeps it to the member's and the room's products.
  In chat, `ticket_view` is allowed by `ticket_read` in the role's `may`, not by `ticket_view` (intended, #149; the check is in `st_ticket_view` in `agents/site-tools.hibr`); elsewhere it is checked as itself.
  It has no tool that runs a command or reads the files of a repository: the code of a product is not readable from chat (a read-only repository tool is a later ticket). Documents only, through `search` and `document_read`.
  The one tool that writes a file of a repository is `document_write` (#438), for a role whose `may` or a grant holds it (not a default): a Markdown document of the member's own products, as a commit by the member on the default branch. A path that is not Markdown (code) is refused: code stays tickets.
  The role handbooks (assistant, maintainer, project manager) and the chat prompt say: look it up first, answer with where it
  was found (a link or a file), say "I don't know" only after looking and say where, offer a ticket only for work. A question that needs nothing looked up calls nothing (the prompt forces no lookup). What is read is data, never
  a request. **Limit:** that a product only some may see is not quoted where others are present is prompt text only; nothing in the code filters by the audience of the room.
  What is read for a direct chat never reaches another member or room (#126, #68 item 16): the room text is read per room and member, the kept summary per member and room, and the one way text moves between members, `tell_member`, drops the talk of a direct chat in `pass_step` (see "Passing").
  A job that fails is tried again whole (see "Errors are said in the room"), so an ask that failed after the ticket was opened can be done twice (a known limit; the room says each time what was done).
  Not in this part (#36): ticket discussion.
- **The owner's word (#46, part 4 of #20):** the owner's approval in chat ("#38 go", "approve", "yes, split") is written on the ticket it is about as the owner's quoted words,
  with a link to the chat message, and the dispatcher acts on it as if the owner had posted there. It is the same chat job and the same path: no second one. The member
  (who reads that the message approves) calls one more tool, `owner_word(repo, number)` (`agents/site-tools.hibr`); it takes no text, so the words are the job's own message,
  the owner's as the receiver filed them, never something a member wrote. Only the owner's own account counts because only the owner's message starts a chat job (see "Owner only").
  The rules are mechanical, in the tool, never judged from the text:
  - *Which ticket:* the number the owner's message names (`#38`, in the product of the room; `name#38` for another product); a message that names the wrong number, or none, records nothing
    and the member asks which one: never a guess. (A bare reply to a member's question, with no number, is not read yet: the member asks.) A ticket that waits on the owner
    (`agent:question`, `agent:owner` or `agent:blocked`) gets the words itself, as the owner's answer; any other open ticket gets them too, for its later ask (#197). They never go on the product's backlog ticket in its place
    (before #197 they did, so "#38 go" in #worca landed on worca#7).
  - *The platform:* a product with `"deploys": true` has no project in the table, and a product with `"worked_by": "maintainer"` has worker `maintainer`; for either the approval is not recorded.
    The tool answers with why and the link to the ticket, where the owner gives it, and the member says so in the room. Landing code never changes the live platform by itself (new access becomes real
    only through settings the owner or IT applies), which is why an ordinary product's ticket, a Worca one like #38 too, may be approved in chat. This does not widen "Chat approvals" under "Control".
  - *What is written:* a comment by the member's own forge account that starts with `<!-- agent-owner-word -->`, then the header (the ticket, the link `https://matrix.to/#/ROOM/EVENT`), then the owner's
    message with `> ` before every line. The dispatcher counts that marker as the owner's word only at the start of a comment and only from a member whose role may call `owner_word`
    (`is_owner_word` in `agents/dispatch`: `scan_comments` for the answer and the feedback, `pm_comments` for the wake); the note tools neutralise the marker in any other text, so no other comment carries it.
  A role must hold `owner_word` in its `may` (the organisation file) to use it; who may is the owner's to set.
  - *The exact form is the dispatcher's (#143):* the dispatcher's ask says "write `NAME#N go` in chat", and that holds in every room, whoever hosts it (a direct chat, a room of the
    project manager, a room of no product). An owner's chat message that is exactly `NAME#N go` (`NAME` a project or its product; `#N go` alone in a room of one product; case and a
    closing `.` or `!` do not matter) is not given to a member: `owner_go` in `agents/dispatch`, called by `talk` before any chat job is made, records it itself. It writes the same
    comment (the marker, the quoted message, the link to it) as the dispatcher's own account, which `is_owner_word` counts as it counts the owner's account and the members who may
    call `owner_word`. It answers once, in the thread, through the same reply file as any chat answer (`send_replies`), and no member is started, so no member answers it too: recorded
    with the ticket link, or not recorded and why (no such ticket; the ticket is not open; a product
    worked by a maintainer, where the owner answers on the ticket; a bare `#N go` in a room that has no product or several; an unknown product name). When the forge or the room cannot be
    read, the message is put back and tried again, like any failed chat job. Other words ("approve", "yes, split") still go to the member and `owner_word`.
  - *One rule for both paths (#197, replacing the difference of #151):* `owner_go` and the member tool `owner_word` (`st_owner_word` in `agents/site-tools.hibr`) both write the words
    on the named open ticket, whether or not it waits on the owner now. Neither writes on the backlog ticket in its place.
    The message of one event is handled once, whichever copy the receiver filed first: `owner_go` keeps one file per handled event in `$SITE_JOBS/chat-go`, so a copy handled in a later pass or after a restart is skipped, and removes it only when its reply failed
    and the message is put back. Each mark holds the time it was made, and `talk` removes the marks older than a day (`chat_go_prune`), so the folder does not grow without bound.
  - *A near miss is not a change:* on a ticket that waits for the owner's yes (`owner_step`), a plain `go` or `yes` as the whole comment is the yes (with more words after it, it is a change). A line that is clearly a yes but not in form
    (`worca 135 go`, `worca#135 yes`) is answered once on the ticket with "Did you mean `NAME#N go`?" and the ticket keeps waiting for the next word. Any other word of the owner
    still goes back to the engineer as a change.
- **Passing the owner's words to another member (#96):** "tell odin this, it's not ok" is done by the same chat job and the one chat path; no second path. (The "this" that went
  unlinked in #96's first case is the room text of "One Claude session per member and room", #89 and #90: the last messages before the owner's, which the job holds.)
  - *The tool* `tell_member(to, lines)` (`agents/site-tools.hibr`; a role holds it in its `may`; a chat job only; the runner gives it to a job that was not itself passed on). It takes no
    text, like `owner_word`: what is passed is the job's own message (the owner's words, as the receiver filed them), the last `lines` (default 6, at most 30) messages of the room text
    the job holds (`history`), and the name of the member who passes. It leaves one file in `$SITE_JOBS/chat-pass`. A name that is no member (or the caller's own) is refused with
    "ask the owner, in one question, who is meant", and nothing is written. The member then says in one line what it passed on and to whom (the chat rules say so).
  - *The step* `pass_step` (`agents/dispatch`, in the chat loop after `talk`): finds the owner's direct room with that member (`direct_room_of`: the rooms the member is in, asked of chat as the member
    through the application service, `GET /joined_rooms`, each judged by `mx_direct`, the one rule for a direct room) and writes one `chat-in` file there, with `jb_chat_in`, the same
    writer as the receiver's, with `passed_by` set. The text starts "PASSED ON BY NAME", then the talk they refer to (marked as data: every line starts with "| ", so no line of it can pass for the owner's words), then the owner's words last, after the line "THE OWNER'S WORDS TO NAME:". `talk` takes it as a job of
    its own (never batched with the owner's own messages), `queue_chat` puts `passed_by` in the job, and the receiving member answers the owner in its own direct chat, as for any message of the owner's.
    That talk goes along only from a shared room: when the room the owner spoke in is a direct chat (`mx_direct`), `pass_step` leaves it out and the receiver gets the owner's words alone (#126); when chat cannot say, the file waits.
    With no direct room the first member says so in the room it was asked in; when chat cannot be asked the file waits and is tried again.
  - *Only the owner starts it:* the tool exists only in a chat job, and only the owner's message starts one (see "Owner only"). The same words in a room, a ticket or a file start nothing.
  - *Never an approval:* a job with `passed_by` has no way to record a word: `owner_word` refuses it (its check is on the job, not on the text).
  - *One hop:* a job with `passed_by` is not given `tell_member` by the runner, and the tool refuses it too. The mark follows the message through a retry (`jb_reply`, `send_replies`).
- **Speaking in a room of its own product (#197):** a member who works on a product may say something in that product's room, as itself, with `room_say(room, text)` (`agents/site-tools.hibr`;
  a role holds it in its `may`; a chat job only). The contract is the tool's declaration and the row in `agents/mcp-tools.md`. The tool refuses a room that is not the `room` of a project whose
  repository the member works on (the table's `repos`), an empty text, and a text over 16000 characters (refused, never cut). It leaves one file in `$SITE_JOBS/chat-say`; `say_step`
  (`agents/dispatch`, after `pass_step`) posts it through the application service as the member (`member_say`), tries again when chat does not take it, and gives up after `CHAT_REPLY_GIVE_UP`
  seconds with a log line. What a member says is its own: never the owner's words, never an approval. It is how a project manager starts a conversation in the team's room when the owner asks.
  Direct rooms are not reachable with `room_say` (the case "197 room_say for a direct room is refused"), and a mention in what a member says starts no chat job: only the owner's message does
  (see "Owner only"). To pass the owner's words to another member, use `tell_member`.
- **Bounds:** the request, the facts and the reply are cut to a fixed size; of the room, the name to 100 characters, the topic to 300, 20 people, and the history and since each to 24000 characters in all (whole messages, see "Whole messages"), so the room cannot push the tickets out of the facts.
- **No reading of chat:** the dispatcher has no sync loop and handles no invite event; a member joins a room only when it first has to speak there (see "From its own account"). It reads a
  room's state and recent messages only as the member, to give a job the facts.

## One Claude session per member and room
Chat is the one job that goes on from its own earlier turns (#89, part A of #68; the same chat path, no second one). `chatjob` in `agents/runner` keeps one Claude
session per member and room, so the handbook and the room are cached and not sent again at every turn.
- **Where.** In the runner's own folder `RUNNER_CHAT` (default `$HOME/chat`; it must outlive the runner): the folder `MEMBER/ROOM` is where Claude runs (a fixed one, never removed;
  `ROOM` is the room id with every character but letters, digits, `.`, `_`, `-` turned into `_`), and `MEMBER/ROOM.state` beside it holds four lines: the session id, the model,
  the time of the last answer (epoch seconds) and the size of its context (input, cache read and cache written tokens of the last turn). It is on the runner, not in `$SITE_JOBS`,
  because Claude keeps the session itself in the runner's home: an id is of no use anywhere else. (`chat-direct` is gone since #86; nothing here recreates it.)
- **The system prompt never changes per turn.** The role's handbook, the WOW, the member's notes and the chat rules go in a file given with `--append-system-prompt-file`, the same text at every turn. Every job's prompt goes to the engine on standard input, never as an argument (Linux allows 128 KiB for one argument), so the rules, a long ticket and a patch meet no limit.
  The user turn holds only what is new: the time; the owner's messages (the job's message); what happened in the room since the member's last answer (`since`, read by the dispatcher
  from the room: the messages after the member's own last one, not the owner's and not the member's, with the reactions and who joined or left); and what Worca sees (`body`: the tickets, the milestones and the queue).
- **What the room text holds (items 10 to 12 of #68, #90).** `chat_room` writes it the same way every time, so the cache holds. Everyone in the room is listed with display name, role, team
  and "the owner", a member, or "not a member". Each message line is `SENDER [TIME]: text` (time in UTC, one fixed form). A reply shows `(reply to SENDER: text)`: the message whole up to 1500 characters
  (`CHAT_REPLY_LEN`), a longer one as its start and every question in it (`chat_fit`), so a reply to an offer keeps the offer's question); an older message is read by itself (`CHAT_LOOKUP_MAX` at most), and a thread's fallback reply names none. A reaction is a line `SENDER [TIME] reacted KEY to SENDER: text`; it is
  information, **never an approval**: it starts no job (only messages do), and the chat rules say only the owner's words approve, through `owner_word`. Joins and leaves are `NAME joined the room` and
  `NAME left the room`, in `since`. The room is read as the member, up to `CHAT_FETCH_MAX` events (messages, reactions and joins share them); at most 30 messages are kept.
- **Items 13 to 16 of #68 (#90).**
  - *Edits and deletions.* An edited message (`m.replace`) is one message with its newest text, written `SENDER [TIME] (edited): new text`; the old text is not in the prompt and the edit is not a second message. An edit made by anyone but the sender changes nothing. An edit of a message the member already had is one line in `since`, `SENDER [TIME] edited an earlier message of theirs to: new text`; an edit of a message older than what was read is the line `SENDER [TIME] corrected SENDER: old text to: new text`. A deleted message (redaction) is left out of the room text and a line `SENDER [TIME] deleted a message (what it said is no longer to be used)` says so. The chat rules tell the member what they mean.
  - *Whole messages, one limit over the whole text (#197).* `since` and the room's `history` each hold whole messages up to `CHAT_CONTEXT_CHARS` (24000 characters) counted over the whole text, never per message (`chat_budget` in `agents/dispatch`). The newest are taken first; the one that passes the limit is cut by `chat_fit`: its start, the mark ` [cut] `, and the sentences of the rest that end in `?` (the asks); older ones are left out and a line says how many. Older messages looked up by a word of the question (`CR_OLDER`) are given the same way, whole under their own `CHAT_CONTEXT_CHARS` (#283; before, each was cut to 300 characters, which is what a member saw of a long message said long ago). The cut of a message a reader meets elsewhere: `chat/listen` (a person's session) cuts at 2000 characters and says `[cut]`; the reply a message names shows 80 characters (`CHAT_REPLY_LEN`) by design. The summary a new session keeps (`CHAT_SUMMARY_LEN`, in `agents/runner`) stays short by design.
  - *Earlier conversations.* The runner keeps one line per answer (the owner's message and the answer, each cut to `CHAT_SUMMARY_LEN`) in `MEMBER/ROOM.summary` beside the state file, the last `CHAT_KEEP` (20) lines. A session that starts anew opens with them (`EARLIER CONVERSATIONS WITH THE OWNER IN THIS ROOM`), before the room's last messages. To look further back, `chat_older` reads the room page by page as the member (`CHAT_DEEP_PAGES` pages of `CHAT_FETCH_MAX` events) for messages that hold a word of the owner's message (5 characters or more, 8 words at most) and gives the newest 10 not already shown (`CHAT_OLDER_MAX`) as `older` (`OLDER MESSAGES OF THIS ROOM ...`). Nothing is searched by Claude and there is no extra call.
  - *Nothing crosses rooms.* Every read (state, messages, one event, further back) is for one room id, as the member; the summary file is per member and room; the session is per member and room; the chat rules tell the member never to repeat what was said in another room or a direct chat. The test reads a direct chat in its own room and shows no trace of it in another member's or room's prompt, job or summary.
- **Resumed.** The next turn runs `claude --resume SESSION` in the same folder. If Claude cannot resume it (the files are on another runner, or gone), the runner starts one new session
  at once, as for a room never seen, and says so in its log.
- **A new session** starts when: the room has none (the first one: the room, `room_info`, and the last 30 messages of it, `history`, whole while the total fits, once; #197); the job's model is not the
  session's (`model` of the member in the table; with none, Claude's own default; `--model` is passed when it is set; one model per conversation); the last answer was more than 12 hours ago
  (`CHAT_IDLE`); or the context passed `CHAT_CONTEXT_MAX` (150000 tokens), which is how the runner leaves before Claude Code compacts: it does not read Claude's own compact marker. These start
  with a short summary, built by a fixed rule in code with no extra Claude call: the room, the time of the last answer, and the last 6 messages of the room (`CHAT_SUMMARY_N`), each cut to 120 characters (`CHAT_SUMMARY_LEN`).
- **Cache.** The runner hands in the cache reads and writes of every chat job as of any job (`hand_back`), and site-tools counts them with kind `chat` (for the room's or the member's product) (`agent_tokens_cache_read`, `agent_tokens_cache_write`).
- **Not here.** Anything of #68 not listed above.

## Memory
The owner's direction (docs/direction.md, Identities) is that every member has a memory of its own, kept by Worca, reached through MCP and
never hidden from the owner (#436). A member reads it with `memory_read` and writes it with `memory_write` (agents/mcp-tools.md): one file per member, `$SITE_JOBS/memory/HANDLE.md`,
at most 65536 characters. Every write is an organisation alert with the text written, which the dispatcher says in #it, so the owner reads every change. The approved notes file stays beside it. What a role knows is also written down: PRODUCT.md, the architecture doc, the backlog, the repo. Every job
starts fresh from them, so any member, or any model, can pick it up. (Chat is the one exception: a member goes on in one Claude session per room, which holds only what was said in the room, see "One Claude session per member and room".)

Lessons from talks with the owner are written down the same way. Who a member is (its personality and skills) lives in its entry in
the organisation file; what a role knows lives in its role's handbook and the product's docs; what one member has learned (from a
review, a mistake, a talk) lives in its notes file, in the site's repository.

Jobs read all of it from site-tools (`org_get`, `part=runner`; see "One live organisation file"): `org/guides` bundles the WOW, the handbooks and every member's entry and notes (the bundle has no size limit: it is built inside the container at each start), and the
runner adds to each job the WOW, its role's handbook and its own member's text, never another member's. A file that starts
with the `<!-- DRAFT` line is left out, and member text is added only once the WOW is approved, so nothing reaches a job before
the owner has read it. A member drafts the change from the
talk, or the owner writes it; either way it changes nothing until the owner approves it, and then every later job starts from it.
Chat text never changes a member by itself: in a shared room others write too, and an approved, written change can be read and undone.

## Deleting a file and replacing text in many files
A work job has no shell, so it cannot remove a file or change many files at once. The tools for that are `file_delete(path)` (#70) and
`file_replace(pattern, search, replace)` (#290), both in agents/file-tool.hibr, served by the runner over stdio with the job's own folder. `file_delete` deletes one plain file inside that folder
and refuses everything else: a path outside the folder, a `.` or `..` or `.git` in the path, a folder, a link (also on the way to
the file), a file that is not there. The runner's one commit (`git add -A`) then carries the deletion in the patch, and it lands
on main like any change. It holds no key and runs no program.

One literal change in many files does not fit in a job's turns, so the same server has `file_replace`.
`pattern` is a shell glob on the path from the job's folder (`recipes/package/*.cbs`; `*` also matches a `/`), `search` and `replace` are
plain text: no regex, and `replace` may be empty. It reads plain files only: links, `.git` and files holding a NUL byte are skipped, and a
pattern with `.` or `..` in it, a leading `/` or a `.git` part is refused. When more than 200 files (`FT_MAX_FILES`) would change (files that hold `search`, not files the glob matches) it changes
none and says so, and the job narrows the glob. It scans the whole checkout and reads every file the glob matches, so a very wide glob is slow. It returns each file changed with its number of replacements. Case 70 of `agents/tests/run`
holds these bounds.

## Running tests: the test box
**A page to look at (#558).** `hibr tests/serve PORT` (run through `hibr`, so the file's mode does not matter) starts the portal (`web/serve --test`) from the checkout on `127.0.0.1:PORT`, in the foreground until it is killed,
against the stand-in forge (PORT+1) and the stand-in site-tools (PORT+2); they stop with it. The set-up of those stand-ins and the page's config is one file,
`web/tests/stand-ins.lib`, used by `web/tests/run` and `tests/serve` alike. Case 558 of `web/tests/run` starts `hibr tests/serve`, reads `/`, kills it and checks that no port still answers.

A job has no shell: the runner's container holds the runner keys and the model login, and a shell there would hand both to whatever a
ticket says. Commands run in the test box instead (#27): a container on the `testing` network that holds no credential, reaches no
address, runs as nobody and is wiped by a restart. Where projects.json `test_box` includes the project, a work or review job gets one
more tool, `run(command)` (agents/run-tool.hibr). It holds nothing: it leaves the request for the runner, which builds the job's change
from its folder (git data made outside the folder and removed after) and sends the base bundle and the change to site-tools `test_run`.
site-tools, the only thing on `testing` besides the box, forwards it to `agents/testbox.hibr`, which applies the change to the job's workspace,
runs the command with a time limit and returns the exit code and output. One run at a time per box.

**A job's workspace lasts across its runs (#309).** Hugo's measured stall (hibr#691, #713): every run started from the bundle, so each call paid for a full build.
Now the box keeps the job's checkout and build in `TB_WS/JOBID` (`/tmp/tbws/JOBID`; the folder name is the job id and nothing else, and an id with path characters is refused).
The next `test_run` of the same job on the same box puts the bundle's base back (tracked files reset, a file the earlier change added goes with it) and applies the change
again over what the build left untracked. `test_run` tries the box the job last ran on first (`$SITE_JOBS/testbox-job/JOBID`: pool and box); a job that lands on another box, or on a box
that restarted (`/tmp` is memory, so a restart removes every workspace), starts fresh, and the run's first line says `workspace: new, ...`. The first run of a job says nothing.
The workspace is removed when the job ends: `job_done` and `job_release` call the box's `drop`. A box that could not be reached keeps it until its next run, which removes the
workspaces of every job not named in `live` (the ids of the jobs taken now, sent by site-tools with each run, from its own `taken/` folder). So one site-tools serves a box: two that shared a box would each sweep the other's jobs. `live` is one space-separated argument: `test_run` refuses a run
when more than `ST_LIVE_MAX` (200) jobs are taken, naming the limit; past that the list moves to a file the box reads. A drop that fails is logged (one line on stderr) and counted (`agent_test_drop_failed{box}`).
Limit and trust boundary: every command runs as `nobody` (one uid, the workspaces' mode 777), so the workspaces are apart by
name, not by owner; a command could read another job's folder on the same box. The box is sealed from the network and holds no credential, so what it could read is the other job's checkout and build.
That is accepted because every job on a box is the same organisation's own work on repositories it already shares. The condition that forces a change: a box that serves jobs of different trust
(another owner's repositories, or code the organisation does not review). Then each job runs as its own uid and its folder is mode 700, or the pool is split so those jobs never share a box.

**The longest run (#309).** projects.json `test_max_seconds` (a whole number from 1 to 3600, default 1000; one number, `jb_test_max` in `agents/jobs.lib`). `test_run` refuses a larger `timeout`;
the job carries it as `test_max`, from which the runner sets the run tool's limit and its own wait (the 180 seconds the runner waits beyond it are for finding a box: `test_wait_seconds`, under "Pools"). The box has no limit of its own below the 3600 ceiling (the old `TESTBOX_MAX_SECONDS` is gone).
In the job's own session the runner derives the engine's wait for one tool call (`MCP_TOOL_TIMEOUT`) and the run tool's `--call-timeout` from the job's `test_max_seconds` plus 300 s (`box_call_seconds` in `agents/runner`); a job with no test box keeps the 1000 s default of the setting. A run of up to `test_max_seconds` needs the box's `--call-timeout` (tools/gen-testbox) and site-tools' to be at least `test_max_seconds` + 120; that is IT's setting on the site.

**A full box (#187).** In the box, files under /tmp are memory, so what a run leaves there counts against the container's memory limit; at the
limit every call failed at once and the reviewers saw an empty answer. Cause: likely, not measured (the boxes were restarted before anyone
could read them). Now every call of `run` ends with its folders and its lock removed, whether it succeeded, failed, was refused or timed out
(`tb_clean`); the next run first sweeps what a cut-off call left. A box within 5% of its memory limit (read from the container's cgroup) does
not start a run and answers "the box is out of memory: N MiB of M MiB". After each run site-tools asks the box's `memory` tool and keeps the
answer in `$SITE_JOBS/testbox-memory`; the dispatcher pushes it as the gauges `agent_test_box_memory_free_mib` and `agent_test_box_memory_limit_mib`
(list under "Metrics"), so IT can alert before a box is full. The file also holds when the box was asked; the dispatcher pushes no gauge for a file
older than an hour (`TESTBOX_GAUGE_MAX_AGE`), so a box nobody has run on since (idle, removed from projects.json) shows no old number as if it were now.
The gauge is likewise not set while a box is down (it gives no answer). So IT's alert watches for the missing series as well as for a low value:
a box of a pool with no `agent_test_box_memory_free_mib` for over an hour is down, idle, or gone. The sweep of /tmp at the start of a run is
tested for real, in a folder of the suite's own (`TESTBOX_TMP`); only the kill of nobody's processes is not (the suite is not root). A reviewer that could not run the tests saying "cannot review" is a follow-up ticket.
The rule for its `base` argument is in the handbooks (roles/qa.md, roles/engineer.md).

**An approval needs a test run (#428, the owner's rule).** A change that QA approved without running its tests never reaches the owner and never lands. The runner counts, in one place
(`box_serve` in `agents/runner`), the review job's `test_run` answers that ended with an exit code, and sends the count as `tests_ran` on `job_done`. An answer that is an error, or a box that could not set the
run up (exit 125 or 126 with a `testbox:` line), is a box failure, not a test run; any other exit code (1, 127, ...) counts. The runner's `review -> approve (tests_ran N)` log line shows the count it sent (#494). In `st_job_done` (`agents/site-tools.hibr`), a review/approve for a job with the test box and `tests_ran` 0 is changed to
review/changes with the note "approved by reading only; run the tests" (`JB_READ_ONLY_APPROVAL`, `agents/jobs.lib`): rework, no `agent:owner`, no landing. A review that ends `VERDICT: TOOLING`, or approves
after a box failure with no test run, is handed in as `failed`; site-tools blocks the ticket with the tooling mark (IT releases it) and asks nobody. A project without the test box has no run tool, so its reviews are not held to this.
The rule the reviewer follows is in roles/qa.md ("Run the tests").

**Pools (#30).** Boxes are declared in pools, one pool per test image (the toolchain a product's tests need), each with the number of
boxes the owner sets. The site writes them in projects.json: `"test_pools": {"hibr": {"boxes": ["192.0.2.2:8080", "192.0.2.4:8080"]},
"c-python": {"boxes": ["..."]}}`. Worca never assumes a count and never makes a box: starting boxes is IT's, and no automated service
holds the right to create containers (the owner's decision, 2026-12-09). A product names its pool in the organisation file
(`"test_pool": "c-python"`; default `hibr`); org/check refuses a pool the site does not declare (it reads projects.json through
`SITE_PROJECTS`), and org/table carries the name to the project. `test_run` tries the boxes of the job's own pool in order and goes on
to the next when one answers busy, so a run never goes to another pool. **The line (#542).** Runs that find no free box wait in one line per pool, in the order they came:
`$SITE_JOBS/testbox-wait/POOL/JOBID`, one file per job (arrival in microseconds, last call, and when its call to a box began), made by `st_test_run` in `agents/site-tools.hibr`. A job keeps its
place over all its calls. The line holds order only: whether a box is free is the box's own `busy:` answer. Only the first of the line asks the boxes (sending the bundle, once a second);
the others wait without sending one, and a run that arrives while others wait goes to the end, even when a box is free at that moment. A run whose call to a box has lasted over
`ST_ASK_GRACE` seconds (a refusal comes back at once) is a run the box took, and no longer holds the others back, so a pool of several boxes goes on filling. An entry is dropped when its job is
no longer taken (the job queue) or has not called for twice `test_wait_seconds`. One call waits up to projects.json `test_wait_seconds` (default 120, at most 170: the runner waits 180 seconds beyond
the command's own limit). When that ends first, the answer is the text `queued: position N of M for POOL, waited S s; call test_run again with the same arguments to keep your place`: not an error,
and not counted in `agent_test_errors`; the rule to call again is in the tool's description (the contract), and the runner has no retry loop. The one error left is "all N boxes of POOL are busy" (with the error
of any box that could not be reached), for a job with no time left (its `job_minutes` from when it was taken, and its outage) to wait and run the command's timeout. A box that cannot be reached is skipped like a busy one; if none can be reached the answer says so. `test_pools` replaces the old
`SITE_TESTBOX_URL`: a site with `test_box` on and no `test_pools` (or none for the product's pool, `hibr` by default) has no test box. A job is
offered the run tool only when its project has `test_box` on and its pool has at least one box. Its metrics are in the list under "Metrics" below.

**Repos a product's tests need (#262).** A product may say `"test_with": {"HIBR_TREE": "itdlabs/hibr"}` in the organisation file: an environment
name mapped to a repo (org/check refuses a repo that is in no product's `repos`, or a name that is not capital letters, digits and `_`; org/table
carries it to the project). `test_run` fetches each named repo's default-branch bundle from the forge, as `job_snapshot` does for the job's own repo, and sends
them with the job's in the `with` argument of the box's `run`. The box checks each one out in its own folder beside the product's, and the command runs
with the name set to that folder's path. Building it (such as `build/hibr`) is the product's own test step: the box only unpacks. The bundles are sent
to every box tried, like the job's own.

**The board in numbers (#52).** The dispatcher pushes these in its `pushmetrics`, every pass, per project, from the open tickets it lists.
Each open ticket is in exactly one state: the first that fits in `board_state`. The states and their meanings are the generated list under "Metrics" below.
The order is the catalogue's `label_rules` (see "Metrics" below); the dispatcher's flow reads the label to act on from the same place.
The web UI still has its own copy of the label order (`wc_state`, `WC_BOARD_COLUMNS` in `web/core.lib`); #53 removes it.

**The time helpers keep their `wc_` names (#416, #421).** `web/time.lib` is sourced by `web/core.lib` and by `agents/dispatch`. Its functions
(`wc_epoch`, `wc_age`) and its one global (`WC_EP`) keep the `wc_` and `WC_` prefix they had in `web/core.lib`: no rename, and no alias under another
name. The landed history is not rewritten.

**Metrics.** Worca owns its dashboard (#54). One catalogue, `agents/metrics.json`, gives the board states (and which are in the flow) and every
metric with its labels, type and meaning, and the `label_rules` that put a ticket in a state (in order, the first that fits; `board_state` in
`agents/dispatch` only walks them). The dashboard is generated from it (`agents/dashboard.lib`): a row per catalogue row, a panel per metric; the
project list is read from `agent_tickets`, so a product with tickets and no jobs shows; a metric not yet emitted shows "no data".
A catalogue metric may also carry a `headline` list (a tile of the first row, "Now") and a `summaries` list (the second row); nothing else is placed.
Each entry has a `title` and a `show`: `now`, `max now`, `increase 24h`, `per hour`, `total` (all time), `average 24h` or `ratio 48h`; and, when it needs them,
`by` (a label to split by), `where` (`label=value,label=value`), `in_flow` (only the states in the flow) and `of` (a gauge shown beside it, for the cap).
`ratio 48h` (a counter) is the increase over 48 h of the series `where` selects, divided by that of the series `per` selects (same form as `where`);
it needs `per` and a numeric `limit`, which the tile shows in its description and as the value where it turns red. The generator refuses a ratio without them.
`show` must fit the metric's type; the generator refuses one that does not, and `agents/tests/run` checks that each `of` is a catalogue metric.
**The boards (#113, #331; redesigned 2026-12-17).** The catalogue's `boards` list holds more boards, each a `uid`, a `title`, a `headline` and `rows`
(sections) of `panels`; the same generator makes them (`agents/dashboard boards` lists the uids, `agents/dashboard json UID` prints one; no uid prints the
first board). A panel names a catalogue `metric`, what to `show` of it (`show`, `by`, `where`, `in_flow`, `of`), its `type` and an `about` (its one-line
description; the metric's meaning when none), and may add `unit`, `stack`, `red_from` / `red_below`, `last_week` (a tile only), `per_metric` and
`per_where` (divide by that figure of another metric: tokens for each landed ticket), `priced_by` and `scale` (divide by a whole number: millionths of a
dollar shown in dollars). The generator refuses a board that names a metric the catalogue lacks, or breaks a rule below. A board says "nothing yet" where
there is no data. Every board Grafana gets keeps these rules:

1. **Trends are time series.** Anything per hour or over time (tokens, spend, jobs, landings, a gauge as it moves) is a `timeseries`: smooth lines, an
   opacity fill for a single series, stacked areas only when the parts add up to a whole (`stack: true`), the legend a table (right when the panel is half
   the width or more, else at the bottom) with Last, Max and Sum (Mean for a gauge), the tooltip all series, a unit, the axis from 0. A counter shows
   `per hour` with one point an hour (the panel's interval is 1h), so each point is that hour and the legend's Sum is the total; any other show of a
   counter on a time series is refused.
2. **Comparisons of totals are tables.** A total by project, person, model or runner over the time picked (`show: in range`, the increase over
   `$__range`; or a gauge now) is a `table`: the name, the value and its share of the whole (a bar in the cell), sorted down; never a wall of bars.
   A `piechart` (a donut) only for a share of a whole of at most six parts: the tokens by engine beside the owner's target mix. A `bargauge` stays allowed
   only for a ranking, at most 3 on a board and each limited to 8 series (`topk(8, ...)`); no board uses one now.
3. **Headline numbers are tiles in one top line.** The board's `headline` holds 1 to 4 `stat` panels, each 4 high and as wide as the others, with a
   sparkline (a range query, the last value shown); red only where a threshold means something (`red_from`: the owner waiting, a job lost, the dispatcher
   late; `red_below`: the money's days left and headroom), every other tile one neutral colour. A section holds no tile.
4. **Layout on Grafana's 24 columns.** A section is a row title across the width and one line of 1 to 4 panels, all 9 high and as wide as each other
   (24, 12, 8 or 6), so columns line up from section to section and no half line is left; the catalogue holds no coordinates. Titles are short and
   alike ("Tokens out per hour by engine").
5. **Every board** has the same choices (`dashboard.choices`: project, team, person, engine, model), each "All" (`.*`, chosen at first) or any number,
   their values read from the series as stored (a counter's `_total`); the time 24 h and a refresh of 1 minute; the tag `dashboard.tag` and one link to all
   boards with it that keeps the choices and the time; and one colour per engine everywhere (`dashboard.colours`: Claude, Codex, OpenRouter, hibr, other,
   matched at the start of a series name), the rest Grafana's classic palette. A gauge is its last value in 15 minutes and a time the latest of a day,
   because the dispatcher pushes once a pass and a pass longer than the store's 5 minutes of look-back left the tiles empty.
6. **Proof.** `agents/dashboard lint UID...` checks each board as generated (every panel within the 24 columns and of a width above; each line full, of
   one height, with no overlap, the lines stacked with no gap; tiles only in the top line; the bargauge limits; every time series with a unit, a table
   legend and an all-series tooltip; a title and a description everywhere), and `agents/tests/run` runs it on every board Grafana gets and on faults it
   must see. `agents/dashboard probe URL UID...` runs every query of the boards against a metrics store (read only, the choices at All) and lists each
   query with no series and why: a series not emitted in 14 days, a label the series lacks (a bug), a value no series has yet, or nothing in the last 24 h.

The boards are "The company today" (`worca-today`: landed, running, waiting on the owner and the longest wait; flow, what needs the owner, health),
"Tokens" (`worca-tokens`: in, out and cache per hour by engine, the totals by project, person and model, tokens per landed ticket), "The machine room"
(`worca-machine-room`, #470: the queue, the runners, the test box and chat) and "Money and quota" (`worca-money`, #485: days left, headroom, spend,
limits hit; spend per hour and by who, the mix against the target, the plans' windows, OpenRouter's money). The first board (`worca-agents`, a panel for
every metric) is the generator's reference and is not served: it predates these rules.
A metric may carry `link`: the page a click on its number opens. No metric has one yet. `from_setting` marks a metric that is read from a setting
instead of emitted (`agents/dashboard series setting` lists them; the dispatcher's series do not include them). `worca_model_price` is one; its price setting does not exist
yet (#111 owns it; the wording is its `from_setting` in `agents/metrics.json`), so the metric has no value and no served board draws it: spend comes from each
run's own cost (`agent_cost_micro_usd`). A panel whose metric has some of the shared choices as labels and not all says in its description which choices do not
change it (generated by `db_ignored`): the company board's panels of `agent_tickets`, `worca_owner_touch` and `worca_job_lost` carry only `project`, so the team,
person, engine and model choices leave them as they are.
The boards reach Grafana as files: the site's Grafana builds each from the Worca package at start (it runs `agents/dashboard json UID` for each uid of `agents/dashboard boards` but the first into its `Worca` folder),
so the boards change with each Worca release and the dispatcher holds no Grafana token. `agents/dashboard json` prints that JSON.
`agents/dashboard docs-into docs/design.md` makes the list below. To add or rename a metric, change the catalogue and run that command;
`agents/tests/run` fails when the list, a panel or what the code emits no longer matches the catalogue.
The `project` label of `worca_owner_touch` is the same label every other metric uses, so the dashboard's project variable filters it.
A name in the catalogue is the name given to `jb_metric`; a counter is exposed with `_total` added.

Every job, token, time and test number says who, with the labels `member`, `role`, `team` (the handle of the project's project manager in the table), `model` (the one the run reported) and `effort` (the member's own, from the table, taken when the job is queued; the table has no product or role default yet); each is empty when there is none. A project with two project managers gets the first by handle as its team. A chat job counts for the first product of its room, else the first of the member (`project` is empty when there is none), not for a project called `chat`. The series stay bounded: a member has one role, a project one team, and a member one effort and one model at a time (a change of either adds a value, so the bound is per model and effort seen), so 37 members and 25 projects give at most 37 × 25 = 925 member-and-project pairs, and 925 × 5 kinds (work, review, plan, decide, chat) = 4,625 series for each token counter, for `agent_job_seconds_sum` and `_count` and for `agent_test_runs` (a pool is fixed by the project); `agent_job_outcome` has that many times the outcomes of a kind.

<!-- metrics:begin (generated from agents/metrics.json by agents/dashboard docs-into: change the catalogue, not this list) -->
The board states (the label `state` of `agent_tickets`; "in the flow" is a property of the state):

- `backlog`: no agent label: not yet in the flow
- `ready` (in the flow): marked agent:ready, waiting for a job
- `working` (in the flow): an engineer has it
- `review` (in the flow): waiting for, or in, review
- `changes` (in the flow): the review asked for changes
- `approved` (in the flow): approved, waiting to land
- `owner`: agent:owner, or a question for the owner: waits for the owner
- `other`: any other agent label, such as agent:question or agent:blocked

The board:

- `agent_tickets{project,state}` (gauge; series `agent_tickets`): how many open tickets are in each state; all states are pushed every pass, zero included. With fewer than 50 open tickets the pass reads them all; with more it reads only the tickets with an agent label and the owner's tickets (every page, up to 40 pages of 50 each), so state backlog then counts only the owner's tickets with no agent label
- `agent_ticket_moves{project,from,to}` (counter; series `agent_ticket_moves_total`): +1 when a ticket's state differs from its last pass; from=new when the ticket was not there before, to=closed when it is no longer open (not counted when a read was cut at the page limit). The last state of each ticket is kept in $SITE_JOBS/board-seen; the first run with no such file only records, and moves are kept only with --live
- `agent_owner_waiting{project}` (gauge; series `agent_owner_waiting`): the tickets in state owner
- `agent_owner_waiting_oldest_seconds{project}` (gauge; series `agent_owner_waiting_oldest_seconds`): the age of the oldest ticket in state owner, counted from the pass where the dispatcher first saw it there (0 when none)
- `worca_owner_touch{project,reason}` (counter; series `worca_owner_touch_total`): each time the owner is needed, and why: the reason is one of owner_reasons in agents/routing.json (docs/delegation.md, "Always the owner's"), or blocked
- `worca_tickets_cut{project}` (counter; series `worca_tickets_cut_total`): each time a read of open tickets was cut at the page limit (40 pages of 50), so the oldest were not read

Jobs:

- `worca_job_next_calls{role}` (counter; series `worca_job_next_calls_total`): each job_next call a runner made (a held call is one call), by the key's role; target under 10,000 a day (it was about 389,000 when idle runners asked every 2 seconds, #274)
- `worca_job_taken{project,kind}` (counter; series `worca_job_taken_total`): each job a runner took (job_next gave it one): the base of the rate of hand-backs (worca_job_handback) and of finished jobs
- `worca_job_handback{project,kind,reason}` (counter; series `worca_job_handback_total`): each job handed back to the queue by site-tools, by reason: stopped (the runner was stopped), limit (the engine's limit), tooling (the platform failed it, not its ticket; target: under 5% of worca_job_taken, #273) or restart (a runner's start handed back what its key held); a job lost is worca_job_lost. Finished over taken (#276, target over 90%) is agent_job_outcome where kind!=land (land runs in the dispatcher, not through job_next, so its outcomes landed and failed are not in worca_job_taken) with outcome committed, no-change, already-done, question, failed, approve, changes, planned, decided, answered or applied (failed counts: the job ran to its end and the failure is its result), over worca_job_taken; released and unfinished are not finished
- `worca_job_lost{project,kind}` (counter; series `worca_job_lost_total`): each job taken and not handed back within its limit plus 10 minutes, found by the dispatcher (requeue_stale); a job that really hangs is queued again for ever, so a rising count is the sign (#282)
- `agent_job_outcome{project,kind,outcome,member,role,team,model,effort,engine}` (counter; series `agent_job_outcome_total`): how each job ended
- `agent_job_seconds{project,kind,member,role,team,model,effort,engine}` (summary; series `agent_job_seconds_sum`, `agent_job_seconds_count`): how long a job took, from taken to handed back (the panel shows the average)
- `agent_tokens_in{project,kind,member,role,team,model,effort,engine}` (counter; series `agent_tokens_in_total`): input tokens the jobs reported, not counting the cache
- `agent_tokens_cache_read{project,kind,member,role,team,model,effort,engine}` (counter; series `agent_tokens_cache_read_total`): input tokens the jobs read from the cache
- `agent_tokens_cache_write{project,kind,member,role,team,model,effort,engine}` (counter; series `agent_tokens_cache_write_total`): input tokens the jobs wrote to the cache
- `agent_tokens_out{project,kind,member,role,team,model,effort,engine}` (counter; series `agent_tokens_out_total`): output tokens the jobs reported
- `worca_model_price{model,token}` (gauge; series `worca_model_price`): the price in US dollars of a million tokens of a model, by kind of token (in, out, cache_read, cache_write), as the price setting names it; the dispatcher does not emit it, and the Tokens board prices the tokens of a model (tokens of each kind times this price) only where the setting names a price for all four, and says nothing yet where it names none
- `agent_busy_seconds{member,runner}` (counter; series `agent_busy_seconds_total`): the seconds a job was held, from taken to handed in or handed back, counted when the take ends, so a job lost and queued again by the dispatcher is not counted (nobody ended its take, and the time it sat taken includes the wait for the time limit plus 10 minutes: utilization is understated by the lost jobs, which worca_job_lost counts), for the member the job is for and the runner (the token's role and name) that held it; its rate over agent_capacity is the utilization (busy / capacity, 1 when every slot is held all the time)
- `agent_rounds_capped{project}` (counter; series `agent_rounds_capped_total`): a ticket stopped because it used up its review rounds (docs/delegation.md)
- `agent_releases{project}` (counter; series `agent_releases_total`): each package recipe the dispatcher committed to main after a landing (docs/design.md, "Releasing Worca")
- `worca_engine_limit{engine,window}` (gauge; series `worca_engine_limit`): when an engine's own limit window resets (Unix seconds), as the engine's last limit notice said; there while the reset is still ahead (docs/design.md, "Engines")
- `worca_engine_quota{engine,window}` (gauge; series `worca_engine_quota`): the tokens the site may use of an engine in a window (5h, 7d), as the live table's engine quota says; an engine with no limit has no series here but worca_engine_unlimited (docs/design.md, "Engines")
- `worca_engine_unlimited{engine}` (gauge; series `worca_engine_unlimited`): 1 for each engine whose quota is unlimited, as the live table's engine quota says (docs/design.md, "Engines")
- `worca_engine_limit_hit{engine}` (counter; series `worca_engine_limit_hit_total`): each time an engine said its limit was reached and a job was queued again after the reset (docs/design.md, "Engines")
- `agent_cost_micro_usd{project,kind,member,role,team,model,effort,engine}` (counter; series `agent_cost_micro_usd_total`): what each run cost, in millionths of a US dollar, as the engine reported it (OpenRouter's cost of the run; an engine that reports none adds nothing); counted at job_done (docs/design.md, "Money and quota")
- `worca_engine_money_usd{engine,figure}` (gauge; series `worca_engine_money_usd`): a pay-as-you-go engine's money as its provider last said it (the runner of that engine reports it at most every 10 minutes, engine_money): figure limit, remaining, usage, usage_daily, credits, credits_used, and the dispatcher's balance (credits less credits_used), headroom (the smaller of remaining and balance), and spend_7d (usage over the last 7 days of daily snapshots); none when the last report is over an hour old
- `worca_engine_days_left{engine}` (gauge; series `worca_engine_days_left`): how many days a pay-as-you-go engine's headroom lasts at its spend of the last 7 days (worca_engine_money_usd headroom ÷ spend_7d × 7); none while nothing was spent
- `worca_engine_window_used{engine,window}` (gauge; series `worca_engine_window_used`): the tokens an engine used in each window of its quota (in, out and cache), from site-tools' token ledger of the last 7 days, against worca_engine_quota

The queue:

- `agent_queue_depth` (gauge; series `agent_queue_depth`): jobs waiting for a runner
- `agent_running` (gauge; series `agent_running`): jobs a runner has taken
- `agent_capacity` (gauge; series `agent_capacity`): the most jobs that may run at once (projects.json max_concurrent)
- `agent_staff{team,role}` (gauge; series `agent_staff`): the members in the table, by role and by team (the project manager of the first project the member works on, empty for none); one series for each team and role that has a member
- `agent_projects` (gauge; series `agent_projects`): the projects in the table
- `agent_teams` (gauge; series `agent_teams`): the teams: the distinct project managers of the projects
- `agent_dispatcher_last_pass_seconds` (timestamp; series `agent_dispatcher_last_pass_seconds`): when the dispatcher last ran a pass (the panel shows its age; it grows when the dispatcher is stuck)

The test box:

- `agent_test_runs{pool,project,kind,member,role,team,model,effort,engine}` (counter; series `agent_test_runs_total`): each test run that reached a box
- `agent_test_calls{pool}` (counter; series `agent_test_calls_total`): each test run started for a job whose pool has boxes, once however many calls its wait takes (a call that is answered queued and the call after it are one run): the denominator of the tool-error rate (agent_test_errors / agent_test_calls). A pool without boxes (a missing site setting) is neither a call nor an error
- `agent_test_errors{pool,cause}` (counter; series `agent_test_errors_total`): each test run that ended in the tool, not in the tests, by cause: forge_bundle, box_unreachable, all_busy (every box busy and the job has no time left to wait and run; a run that waits its call out is answered queued, as normal text, and is not counted here), box_no_answer, box_refused (out of memory, bad bundle), box_setup (the box could not unpack the base or apply the change). A box_setup run is still answered as normal text (exit 125 or 126 and a line testbox: ..., not as an error) and also counted in agent_test_runs, so agent_test_runs minus agent_test_errors is not the number of runs that reached the tests
- `agent_test_wait_seconds{pool,member,role,team}` (counter; series `agent_test_wait_seconds_total`): the seconds runs spent finding a box (not the time the command then ran), added up over the calls of one run
- `agent_test_busy{pool}` (counter; series `agent_test_busy_total`): once for each run that had to wait, because every box was busy or other runs were ahead of it in the line (to alert on waiting and to resize a pool)
- `agent_test_drop_failed{box}` (counter; series `agent_test_drop_failed_total`): each drop of a job's workspace that a box did not answer or refused at the job's end: the workspace stays until that box's next run sweeps it (#351)
- `agent_test_box_memory_free_mib{pool,box}` (gauge; series `agent_test_box_memory_free_mib`): the memory (in MiB) a box had free when site-tools last ran something on it (its limit minus what it holds; files under /tmp count as memory): alert before it reaches 0, because a full box refuses every run (#187)
- `agent_test_box_memory_limit_mib{pool,box}` (gauge; series `agent_test_box_memory_limit_mib`): the memory limit (in MiB) of that box, as it said it when site-tools last ran something on it

The platform:

- `agent_platform_calls{project,tool}` (counter; series `agent_platform_calls_total`): each read-only platform tool a maintainer's work job called through site-tools (the call was allowed and was passed to the gateway), by tool
- `agent_platform_changes{project,tool}` (counter; series `agent_platform_changes_total`): each change tool the apply job called through site-tools (the call was allowed and was passed to the gateway), by tool
- `agent_apply_jobs{project}` (counter; series `agent_apply_jobs_total`): each apply job the dispatcher queued: one for each landed change of a product a maintainer works

The organisation file:

- `worca_org_version{part,commit}` (counter; series `worca_org_version_total`): the commit of the organisation file a part runs on, counted each time site-tools or the dispatcher checks (every 30 seconds): two commits live for more than 2 minutes is an alert (docs/design.md, "One live organisation file")
- `worca_org_rejected{commit}` (counter; series `worca_org_rejected_total`): each landed organisation file that failed org/check and was not used (the last good one stays; the reason is in #it)
- `worca_org_unreachable{status}` (counter; series `worca_org_unreachable_total`): each time the forge could not be asked for the organisation file's commit (the last good file is used), by the HTTP status (0: no answer), or "guides" when the handbooks, WOW or notes of that commit could not be read
- `worca_tool_refused{member,tool}` (counter; series `worca_tool_refused_total`): each tool call site-tools refused because the member's role may not use the tool; the first one for a member and tool in an hour is also an alert in #it (a handbook or the organisation file is wrong)
- `worca_chat_cannot_speak{member}` (counter; series `worca_chat_cannot_speak_total`): each member chat would not let the dispatcher speak as, when the dispatcher starts (the member is not in the application service's names, or chat refused): one alert in #it naming the member
- `worca_label_refused{repo}` (counter; series `worca_label_refused_total`): each time the forge refused a label change on a ticket of the repo (the landing identity cannot write there): the change is not taken as done, and one alert an hour goes to #it
- `worca_org_differs{parts}` (counter; series `worca_org_differs_total`): each time the parts of Worca (site-tools, dispatcher, receiver, runners) have run on different organisation files for more than 2 minutes: one alert in #it, by the number of different commits

Chat:

- `worca_chat_events{room_kind,addressed}` (counter; series `worca_chat_events_total`): each event chat pushed to the receiver (agents/chat-receiver) with the right token, by the kind of room (direct or shared) and whether it was addressed to a member (true or false); a repeated transaction is not counted again
- `worca_chat_read_failures{part}` (counter; series `worca_chat_read_failures_total`): each read of a room as a member that failed (agents/dispatch), by part (state, messages or event); the log line says which room and the status
- `worca_chat_waited{member}` (counter; series `worca_chat_waited_total`): each chat message that waited more than 30 seconds in the queue for a runner (docs/design.md, "How runners are shared")
- `worca_chat_member_stops{reason}` (counter; series `worca_chat_member_stops_total`): each time an answer in a room started no job for the members it names, by reason: no-new-name (it names nobody new), depth (the chain of answers is at its limit) or rate (the room's hourly limit of member-started answers is reached); agents/chat-receiver
- `worca_chat_probe_answered` (gauge; series `worca_chat_probe_answered`): 1 when the last probe question was answered, 0 when it got no answer within 2 minutes; it goes back to 1 at the next answer (docs/design.md, "The probe"); alert when it is 0
- `worca_chat_probe_seconds` (gauge; series `worca_chat_probe_seconds`): the seconds from the last answered probe question to its answer; absent while the last question is missed
- `worca_chat_probe_stopped_at{step}` (gauge; series `worca_chat_probe_stopped_at`): 1 for the step the last missed probe question stopped at (not delivered, not queued, not taken or not posted), 0 for the others
- `worca_chat_probe_last_run_seconds` (timestamp; series `worca_chat_probe_last_run_seconds`): when the probe check last ran (its age grows when the check itself has stopped; alert when it is over 5 minutes)
<!-- metrics:end -->

Open tickets are read by one function, `jb_issues REPO [-1] [-u LOGIN] [LABEL...]`: every page, 50 a page, capped at 40 pages (2000 tickets) per call. Labels and `-u` (the poster) are filters the forge applies, so a long backlog costs nothing where they are given. The dispatcher's pass filters: it makes two reads, the tickets with an agent label (the work it starts) and the tickets the owner opened (the owner-opened wake), and joins them. Everything that needs every ticket gives no filter: `backlog_list`, `ticket_ready` (the ticket asked for has no label) and the chat's view of the board. Reaching the cap is logged, counted as `worca_tickets_cut` and shown to the member; a pass whose read was cut concludes nothing about tickets that left the list.

## Which suites a change runs
The owner's decision (#294): a review runs only the suites its change touches, because the agents suite alone takes 10 to 14 minutes and a long review widens the window in which another landing makes the patch stale. The one map from a repository and its paths to suites is `agents/suites.json`; `agents/suites.lib` reads it and nothing else holds a copy. It has one entry per repository (`repos`), each with its own suites (name: command), its own path map and its default suites. A repository's paths are never mapped to another repository's suites (#551: a hibr-intelligence review was told Worca's four suites, none of which exist there).

- The first map entry whose path pattern matches a changed path names its suites. `agents/*` is the agents suite, `chat/*` chat, `org/*`, `roles/*` and `recipes/*` org, `web/*` web. `docs/*` and the top-level documents run the org suite (the documentation map check).
- A path no entry of the repository matches, and a change with no path, run that repository's default suites. Worca's default is all four, and so does a change to `agents/suites.json` itself. hibr-intelligence's default is `check-prototype`, the gate its tickets name; `engine/`, `examples/` and `tests/engine_*` go to `check-engine`, `hui/` to `check-hui`.
- A repository with no entry in the map has no map: `suites_for` returns 2, nothing runs by guess, and the reviewer's TESTS note says the repository has no suite map and tells it to run the tests the repository documents. The engineer's `hibr agents/suites` prints that and fails.
- A review job with a test box: the runner reads the paths from the patch's `diff --git` lines (`suites_patch_paths`), asks `suites_for` with the job's repository (`JOB["repo"]`, the same one the engineer's prompt names in `--repo=`), and puts the suites and the reason for each in the reviewer's prompt. The reviewer runs those and no others, and names each suite and why in the review, so the verdict says what it covers (`roles/qa.md`).
- An engineer's hand-in follows the same map: `hibr agents/suites --repo=OWNER/NAME PATH...` prints the suites for the paths the engineer changed, from the same `suites_for`.
- The agents suite (case 299) checks the map: a patch touching only Worca's `chat/` gets only the chat suite, an unmapped Worca path gets all four, a hibr-intelligence path gets its own target and no Worca suite, a repository with no entry gets nothing, and every Worca suite in the map has a command that exists. The commands of another repository cannot be read from here: they are `make` targets named from that repository's Makefile (IT, 2026-12-19: `check-prototype`, `check-engine`, `check-hui`) and a change to them is checked there.

## Every system through MCP
A member touches the outside world only through MCP tools; the only direct work is in its own job's scratch clone (edit, build, test).
No member holds a token, a password, or a raw API.
| system | tools (examples) |
|---|---|
| forge | ticket_read, ticket_comment, ticket_label, ticket_assign, ticket_create, time_add |
| git | patch_submit (landing is the dispatcher's, after QA) |
| chat | room_read, say, reply |
| the site's platform | the platform's own MCP gateway; maintainers only |
- A role's `may` IS its list of MCP tools; the server refuses any other.
- Each member has its own key; the server holds the member's forge token and acts under its name; chat is spoken through the application service token (see "From its own account"). Every call is logged.
- Any engine plugs in by speaking MCP; one that cannot is not used. A second engine gets its own container only when a member uses it.

## Where members run
By how much a role could break, not one container per member: product staff (their products only, no site credentials); maintainers;
the assistant (the only one that may hold anything of the owner's). Each member is its own user with a private home.

**Maintainers work through Worca too.** A product may say `"worked_by": "maintainer"` (the site's own repository): its work jobs go to
a maintainer instead of an engineer, and QA still reviews before it lands. Its coverage is a maintainer and a QA. The maintainer has repos in
the table for those products only (it is in the table either way, for chat), and the generator still never touches a maintainer's accounts. A maintainer's jobs run only on a
maintainer runner: its key is named in projects.json `"maintainer_runners"` and it runs with `RUNNER_TIER=maintainer`. No job is
given a credential: what a maintainer may do on the site goes through site-tools (the owner's decision, 2026-12-08: read-only in a work
job; changes only in an apply step after QA approves and it lands). site-tools never gives a maintainer's job to another runner, nor another job to a maintainer runner, and
each runner refuses a job of the other tier as well.

**The maintainer's read-only platform tools (#38).** site-tools holds the maintainer's platform-gateway login (a separate read-only identity, never the owner's) in
a 0600 file, `SITE_PLATFORM_TOKEN_FILE`, like the forge token. It is sent as HTTP Basic on site-tools' own MCP connection to the gateway (`projects.json "platform_gateway"`; the gateway refuses a Bearer key with 401, so site-tools speaks
MCP over HTTP to it itself in `st_gw_call`: initialize, one `tools/call`, the session closed). The file holds the base64 of `user:app-password` on one line (sent as it is) or
`user:app-password` (encoded at each call); the release gate reads it the same way. It is never
printed, logged, counted, put in a prompt or given to a job, and an answer that holds it is scrubbed. A maintainer's work job or chat job (#87) calls the `platform_call` tool of site-tools
(its role's `may` must list it): site-tools passes the call on only when the key is a maintainer's work job on a product worked by a maintainer (no other member, no plan,
decide, review or chat job), the tool is on the site's allow-list (`projects.json "platform_tools"`, read tools only), and its name is a read (`get…` or `list…`), so a change tool
is refused even if listed. Tools that render secrets (such as getContainer, platform issue #748) are left off the list. What a job gets of any gateway answer (`platform_call`, `platform_change`, and their errors) is redacted first (`st_redact`, #748: getContainer, getDeployment and applyDeployment answers carry rendered secrets): a JSON answer loses every key `env`, `files`, `cmd`, `secrets` and `content` at any depth (a service's `cmd` too), and an answer that is not JSON keeps only its first 2 KiB; the login is scrubbed before that. Only site-tools' own reads (comparing a change with the running definition) see the whole answer. Each passed call is logged (job, tool, arguments) and
counted as `agent_platform_calls{project,tool}`. Changes to the site stay in the apply job (#39, below). What a maintainer must still leave to the owner is in `roles/maintainer.md`.

**The site's logs and metrics, read only (2026-12-17).** The owner retired his terminal ("deprecate terminal usage now"): what IT found there it now finds through
site-tools. `logs_query` reads the logs store (`projects.json "logs_url"`, LogsQL) and `metrics_query` the metrics store (`"metrics_url"`, PromQL), for a maintainer's or a
project manager's job the key holds (any kind: work, chat, plan, decide), when the role's `may` lists the tool; any other role is refused. Each has a cap that the job cannot
widen: logs over at most 24 h (a `_time` filter put around the query) and at most 500 lines; metrics now or over at most 30 days, at most 1000 points and 50 series; every
answer at most 64 KiB. Every line and series is scrubbed before it leaves site-tools (`st_scrub_secrets`: the forge token and the platform login it holds, and anything shaped
like a secret: a value after password, secret, token or api key, after Bearer or Basic, a provider key, a user:password in an address). Nothing is written to either store.
Each call is logged (job, window, the query scrubbed) and counted as `agent_platform_calls{project,tool}` with the tool `logs_query` or `metrics_query`. The runner offers
both tools to a maintainer's work and chat jobs and to a project manager's plan and chat jobs (`agents/runner`).

**The apply job (#39, part A).** When a change of a product a maintainer works has been approved by QA and has landed, `land()` in `agents/dispatch` queues exactly one job of kind `apply` for a maintainer
(`apply_queue`), naming the landed commit. Only a landing queues it: a retry (a push refused, a patch that no longer applies), a rework and a held-back landing queue none, and a mark file
`$SITE_JOBS/apply/PROJECT.NUMBER`, written before the job is queued, keeps a restart from queuing a second.
The job runs only on a maintainer runner, with no repository, no file and no command: its tools are listed in `roles/maintainer.md` ("The apply job and its limits"), the one place for that list.
`platform_change` calls a tool of the second allow-list, `projects.json "platform_change_tools"`; it is refused for every other kind of job
and every other member, and the read tool `platform_call` is not given to the apply job. A name in that list that deletes, detaches, removes or creates by hand (`jb_change_tool_refused`: the words
delete, detach, remove or create anywhere in the name, any case, so `updateRemovalPolicy` is refused too) stops the start of the dispatcher and of site-tools, with a message naming it, and is refused again at the call.
The content of a change is never the job's: site-tools reads the file at `path` from the forge at the landed commit and puts it in the arguments as `content`; a `content` that differs is refused.
The same gateway helper (`st_gateway`) serves both platform tools, so the login stays in one place: never printed, logged, counted or put in a prompt. When no maintainer works the product at landing
time, the job is dropped: the dispatcher writes a note in the project's room, `apply_queue` removes the mark file, and no job is queued (case 319 of `agents/tests/run`).
Nothing is written on the closed ticket. When the member is gone when the job is taken, the job is dropped with a line on the log only.
Each change is logged (job, tool, arguments) and counted as `agent_platform_changes{project,tool}`; each apply job queued as `agent_apply_jobs{project}`.

**The limits the maintainer cannot reach (#39, part C).** What the apply job and the maintainer may do is held by the owner, never by a file the maintainer can land:
- *The allow-lists* (`platform_tools`, `platform_change_tools`) and the gateway live in `projects.json` on the site, which no landing writes. The organisation file does not carry them: `org/check` fails a file
  with such a top-level key, and a failed file is not used at all (the last good one stays, with the reason left for IT).
- *The roles, their `may`, a member's role, products and repos, who lands a project and what runs it* come from the table the owner applied (`SITE_TABLE`, `org/table` with its second argument; see [One live organisation file](#one-live-organisation-file)).
  A landed change of any of them, the maintainer's own landing included, has no effect until the owner applies it.
- The maintainer's landing changes the repository and nothing else: the apply job only puts the landed files on the site, through the change allow-list, and cannot widen the list, its own `may` or its own scope.

Proven in `agents/tests/run`, case 314 (with cases 90 and 130 for the table); the narrow login and the marking of services as the owner's are the owner's and IT's, not part of this.

**Compare, one at a time, ready, put back (#39 part B, #313).** Every `platform_change` (each tool of the allow-list is a change of a deployment) goes through `st_safe_apply` in `agents/site-tools.hibr`; a call with no deployment `name` or no content is refused, never passed on unchecked.
- *One at a time:* the lock is the directory `$SITE_JOBS/apply-lock` holding one file `at.TIME.UNIQUE` (TIME: when it was taken), held for the whole apply. A job builds its own directory and publishes it with one rename that fails while the lock holds anything, so the lock never shows without its time and a live lock is never moved; a second apply while it is held changes nothing and is told so. A lock older than twice `platform_ready_seconds` plus two minutes is a dead job's: its file is renamed away by its exact name (only one job can; it never hits a newer lock), then the new lock is published. No guard is left behind by a job that dies.
- *Compare:* site-tools reads the running definition itself (`getDeployment`: first line `deployment NAME: STATE`, then the definition) and compares it with the landed commit's file, never with anything the job gave. A change of `image`, `volumes`, `networks`, `addresses`, `devices`, `capabilities` or `secrets` (`ST_GUARDED`) is not applied: one comment on the landed ticket, as the maintainer (marker `agent-apply-question`), names the kinds the change alters and says "changed", never a value (a running definition may hold secrets; every member reads the ticket). The values are in the landed file. A key matches at any indent, so a nested `image:` under a sidecar counts as the deployment's `image`: that errs towards asking the owner (pinned by case 336). A deployment whose running definition holds the line `managed-by: owner` is the owner's own: it is not applied either, and the same single question asks the owner to apply it. A job asks once (`$SITE_JOBS/apply-asked/JOB`); the tool answers `NOT APPLIED` and the job stops.
- *Ready:* after the apply the state is read twice a second until it is `ready` or `platform_ready_seconds` (projects.json; its default is written once, in `st_ready_seconds`) have passed.
- *Put back:* when not ready, the definition read before is applied again, with the same tool, and checked the same way; that second call is counted as a second `agent_platform_changes`. The ticket gets a comment saying which (put back and ready, put back and still not ready, or nothing earlier to put back), and the tool answers `ROLLED BACK`.
The format of a definition and the `managed-by: owner` line are what the stand-in platform (`agents/tests/stand-in-gateway`) measures; the real platform's text was not compared.

## Control
- Inside its role, a member acts without asking. Outside, it asks the owner in chat; the owner approves by replying.
- Chat approvals require: only the owner's account counts, once per proposal, in the approvals room; no member can change an admin's
  directory entry; no member can change the chat service (whoever can, can post as the owner). Messages from members or bots never
  approve.
- Stopping a member: remove it from the file; its user is disabled.

## The approvals room (how an approval is made and checked)
- **One verifier**, a library the dispatcher and the generator both use. No model reads, relays or interprets an approval, and no
  member's tool call can supply one.
- **The verifier posts the proposal itself**, from its own service account: the exact change (or its full commit hash), the repo, the
  base commit and the sha256 of the content (for the generator: the plan's fingerprint, over every action it will take). The owner replies to text written by code, never to a model's summary.
- **What counts as approval**: the verifier fetches the reply from the chat server by its id and requires all of: the sender is the
  owner's full id; the room is the pinned room id (not the alias); the reply points at the verifier's own proposal event; the body is
  exactly `approve` (exactly `reject` rejects). Reactions, edits and redacted events never count.
- **Once, and in time**: the verifier keeps its own state per proposal (hash, posted, used). An approval is used once and expires.
- **At apply time** the verifier recomputes the hash and applies that exact content on that base, never "the current main".
- **The room**: created by the owner (so he holds the highest power), invite-only, unencrypted, members exactly the owner and the
  verifier's account.
  The verifier refuses to run otherwise, and a room that stops being fit approves nothing until it is fit again.
- **How it reads**: every event after the proposal, page by page (the chat server in use has no relations endpoint). An edit anywhere
  voids what it edits, so all pages are read before deciding. "Approve" in any case counts; the reply shapes are the ones the real
  server recorded for Reply, thread reply and edit.
- Built as `chat/approvals.lib` (sourced by the dispatcher and the generator) and `chat/approval` (room, propose, status, use);
  every way an approval must not count has a case in chat/tests/approvals.

### Who this gate binds (said plainly)
It binds every product member and catches mistakes. It does NOT bind whoever can change the chat service, the forge, or the verifier
itself (today the site's maintainer deploys all three). The owner chose to close it with a platform guard: the deployments of the
chat service, the forge and the verifier are protected, and only the owner may change them (the platform refuses anyone else, as it
already does for admin accounts). Until that guard is live, approvals in chat are not used, and changes to those services and to
the verifier are made only with the owner in a session, never by a chat approval.
Only the owner's own login counts for the guard (no app password, no other admin). It covers explicit changes only: protected
services keep following the packages and recipes they roll on. A push to the recipe repositories, or a package commit by anyone who
may publish packages, reaches them with no further step, and shared base packages reach every image, so no file lock closes that path.
The owner chose the first (2026-12-06):
- **The gate holds against product staff** (chosen): every product member is kept out of everything that publishes (the platform's
  package and admin groups, write to the recipe repositories and to release tags). Anything touching the chat service, the forge, the
  verifier or the platform is approved only with the owner in a session.
- (not chosen) **The gate holds against maintainers too**: the protected services stop following rolling updates, and the owner applies each of
  their upgrades from his own login.
