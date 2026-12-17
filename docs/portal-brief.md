# The portal brief

One brief for the whole portal. Tickets #131 (home), #132 (queue), #133 (wiki) and every later page are built to it and reviewed against it. Status: **waiting for the owner's yes** (ticket #135). Nothing is built until then.

Sketches (open them as plain files, no server needed): `docs/sketches/home.html`, `docs/sketches/queue.html`, `docs/sketches/wiki.html`. They share `docs/sketches/sketch.css`, which holds every colour and size; the pages hold none.

## What the owner said is wrong

- Home mixes products and three cards, and says little.
- The queue does not refresh, so it cannot be trusted.
- The wiki is slow and flat; the owner wants a tree of products and their main categories.
- Nothing says how old it is, or what to do next.

Cause, in one line: each page lists what exists. It should answer a question the reader brought.

## 1. Who looks, and why

| Reader | Sees first | Does next |
|---|---|---|
| **Owner** | Three counts, in this order, the same as the queue page and Grafana (one rule: `board_state` over `agents/metrics.json`): **waiting on you** (the owner state), **in the flow** (ready, working, review, changes, approved, with who), **stopped** (blocked, or a question for someone else). | Opens a waiting ticket and says yes or no. Opens a stuck one and unblocks it. |
| **Staff** (the members: engineers, managers, QA) | **My tickets**: what is assigned to me, and what is waiting on me, newest change first. | Opens the one at the top. Looks up a page in the wiki. |
| **IT** | **Is the system healthy**: the queue's running and failed jobs, and the age of the data. | Reads a failed job. Reopens or escalates it. |

The home page serves the owner. Staff and IT start from the queue, which has a filter for "mine" and "failed".

## 2. Every page, and its one job

| Page | Its job | Left out, and why |
|---|---|---|
| **Now** (`/`, round 5, 2026-12-17) | What is happening now, on one screen: waiting on you (with the one action), working now (who, on what, for how long, by project), just happened (the last 2 hours), stuck, a health strip, and the tickets closed per day. | Products table, roles list, member and project counts: not a question anyone brought. They live on Projects and Members. |
| **Queue** (`/queue`) | Every ticket an agent holds or waits on, grouped by state, refreshing itself. | Tickets with no agent label: they are on Boards. |
| **Projects** (`/projects`, `/projects/NAME`) | The list: one row per project with its milestone in progress, its progress and its pace. One project: what moves, its milestones and their stories, its pace (section 2b). | Repository plumbing (it is one line under the name). |
| **Teams** (`/teams/NAME`) | One team: its people, what each works on, engine and model, utilisation and hours; the team's pace (section 2b). | A second list of all people: that is Members. |
| **Members** (`/members`, `/chart`) | Who is on the team, their role, what each is doing now. The chart stays as a view of the same list, not a separate page in the navigation. | A second list of people. |
| **Wiki** (`/wiki`) | Find and read a document: a tree, product then category then page. | Per-repository cards, which hide the structure. |
| **Boards** (`/board`) | Tickets by state, one lane per epic. | Anything the queue already says. |
| **Search** (`/search`) | One box in the header; results grouped by kind (ticket, page, member). | A search page with its own navigation. It is a result list only. |

Navigation, in this order: Now, Queue, Boards, Projects, Teams, Insights, Members, Wiki, and the search box. "Organisation" and "Chart" leave the navigation: Home takes the first, Members the second. A page that cannot be said in one line goes.

## 2b. A project page and a team page (owner, 2026-12-16)

The owner asked for a page per project and a page per team, with graphs, milestones and who works on what, "one source of truth, no parallels". Sketches: `docs/sketches/projects.html` (the list), `project.html`, `team.html`. These two pages may have four sections (tally, milestones or people, pace, now), not three.

| On the page | Its one source |
|---|---|
| Tally: in the flow, stuck | `board_state` over `agents/metrics.json` (the same rule as home and queue) |
| Landed in 7 days, against the week before; ready to landed, median | `agent_ticket_moves` (to landed), from the catalogue |
| Milestones: in progress, next, lined up, done; stories done of all; due | the forge's milestones of the product's repositories (`wc_projects` reads them today); the order is the project manager's |
| A milestone opened: its stories, their state, who holds each | the forge's tickets of that milestone, their agent label and assignee (the ticket line) |
| Pace charts: landed per day, agent hours per day, utilisation, review rounds | `agent_ticket_moves`, `agent_job_seconds` by kind, `agent_busy_seconds` ÷ `agent_capacity`, `agent_job_outcome`: the catalogue entries Grafana's boards draw, read with the same queries |
| A person: what they work on now, engine, model and effort, utilisation and hours | the queue (`wc_member_jobs`), the organisation table, `agent_job_seconds` and `agent_busy_seconds` by member |

- **No parallels.** A chart on these pages and a panel in Grafana that show the same number come from one catalogue entry; the portal never computes a number of its own. Grafana's "Projects" and "People and teams" boards (#471, #472) are the same entries, not a second design.
- **Charts are drawn by the page** from the numbers (inline SVG, no library, no image). **Changed by the owner 2026-12-17:** the portal's own small scripts are allowed (no external library); `web/static/charts.js` adds the hover readout and updates Insights in place, and every page still works without it.
- **One chart** (`templates/parts/chart.html`, round 4): a line per series (an area under a single one) on a light grid, a y axis with 3 or 4 round ticks and units (k and M, $, h, %), dates or times on the x axis, and beside it the ranked list of each series' total and share (the table view). On hover, a crosshair with one readout of every series at that time. The categorical palette is defined once (`--s1` to `--s8` in `web/static/worca.css`, colour-blind safe in light and dark, each its own step), in a fixed order; the 9th and later series fold into "other" (grey). Colour is never alone: every series is named in the list.
- **Insights** (`/insights`, in the menu after Teams): dropdowns for the measure (tokens out, tokens in, cost, agent hours, jobs, tickets closed), the split (project, member, model, engine, team, kind of job, or none), the range (24 h, 7 d, 30 d) and filters (project, member, engine, model). The choices are the page's query, so a view can be linked. The project, team and teams pages draw their charts with the same chart, each with a link that opens it in Insights.
- **Milestones open in place** (`details`): no second page, no script.
- **Built 2026-12-17** (`/projects`, `/projects/NAME`, `/teams/NAME`; docs/design.md, "One project and one team"). The portal reads the metrics store named in its config (`metrics.url`); a "team" is the members of a product. Not built yet: "ready to landed, median" and "review rounds per story" (no series records them), and a `/teams` index (a team is reached from its project). **Round 2, 2026-12-17:** `/teams` and Teams in the menu, a burn-up with a forecast and its risk per milestone in progress, the time each ticket has been in its state (stuck over 24 h), and per person a 14-day hours sparkline and what they work on now with the engine chip (docs/design.md). The two charts with no series stay out.

## 3. One look

**The look (round 6, 2026-12-17, the owner: "a beautiful snazzy login screen ... the logo to be an orca ... the theme consistent and the site much more beautiful").**
- **The logo** is an orca (Worca, orca): simple geometric shapes (the black back and dorsal fin, the white eye patch and belly, the flukes) that read at 16 px and at 120 px. It is drawn inline in the header beside the wordmark "Worca", in the theme's colours (`--orca-back`, `--orca-white`, `--orca-edge`, with a dark form), and served as `/static/orca.svg`, the favicon.
- **The palette** is the sea: deep navy ink (`--ink`), white surfaces (`--surface`) on a pale background (`--bg`), one sea-teal accent (`--acc`, `--acc-soft`); the state colours and the eight chart slots are unchanged. Every value is named once in `:root`, with its dark form.
- **The parts**: cards, tables, charts and the health chips share one radius (`--radius`), one border (`--line`) and one soft shadow (`--shadow`); the header is a white bar that stays at the top, with the logo, the menu (pills, the current one in the accent's soft tone), the search and who is logged in. Focus rings are the accent; hovers are small and quick, and none when the reader asks for reduced motion.
- **The login page** (`templates/parts/login.html`, webserve's login template): one card on a calm sea (a gradient and two waves drawn in CSS and SVG, no image), the large orca, "Worca" and "Your organisation, at work", the two labelled fields, one clear button, and a failed login said kindly inside the card. It works with the keyboard and a screen reader, at 360 px and on a large screen, light and dark.

One stylesheet, `web/static/worca.css`. It already names its values (`--ink`, `--mute`, `--line`, `--bg`, `--acc`, `--err`, `--space-1..4`, `--text`, `--small`). The rule from now on:

- **No colour, size or font in a page.** No `style=` attribute, no `<style>` block, no `<font>`. A reviewer greps for them.
- **No raw value in a rule.** A hex colour or a rem value appears once, in `:root`. Today some rules still use raw values (`.r-*` role colours, `.8rem`, `.4rem`); the build tickets move them into named values. One exception, in the sketches and the build alike: a media query cannot read a variable, so the 40rem breakpoint is written out in `@media`. The sketch stylesheet follows the rule: every other value is named in `:root`.
- **Layout.** One column, at most 72rem wide, centred. The header is the same on every page. A page has one `h1`, then at most three sections, each with one `h2`. No grid of cards unless the cards are the same kind of thing.
- **Type.** One family (the system sans). Three sizes only: text, small (labels, ages), heading. Weight 600 for emphasis; nothing else is bold.
- **Colour.** Ink on a plain background. One accent (green) for links and the current page. One error red. The state colours are used only for state, never for decoration, and each means one thing: **green** (`--acc`) = waiting for the owner (`.wait`); **amber** (`--warn`) = being worked now (`.work`); **red** (`--err`) = failed or stuck (`.fail`, `.stuck`, `.age.bad`). The word on the tag always says the state too. Light and dark both, contrast 4.5 to 1 for text.
- **Spacing.** Four steps, `--space-1` to `--space-4`. No other gap.
- **Parts that repeat.** Each is one class, defined once, in `web/static/worca.css`. The class names are fixed here; the build tickets use exactly these:
  1. **Header**: `header`, `.brand`, `nav` (current page marked `aria-current`), `.find` (search), `.who` (who and log out; header only, not part of the ticket line). Exists today.
  2. **Page head**: the `h1`, and under it the **age line** `.age` (see 4); `.age.bad` is the red failed-read form. `.age` exists; `.age.bad` is added by the build ticket for home.
  3. **Ticket line**: `.line` in a `.lines` list. One row, the same on home, queue, search and boards: `#number` (link) · title · `.proj` · `.tag` · `.when`. The person sits inside `.when` as a `.person`, so the row has five cells and the grid has five columns. `.line`, `.lines`, `.proj`, `.when` exist; the grid is today wider than five columns and the build ticket for the queue sets it to five.
  4. **Person**: `.person`: portrait or initials, name, title. The same on home, members and the chart. Exists only inside `.line`; the build ticket for home adds the standalone rule.
  5. **State tag**: `.tag` with `.wait`, `.work`, `.fail`, `.stuck`: the word, with the colour as a second signal, never colour alone. Exists today.
  6. **Count**: `.count` (a big number `b` and its label `span`, a link to the list behind it) in a `.tally` row, with `.wait` and `.stuck` for the state colours. Exists today. The build also has a `.counts` class, but it is a different thing: the row of state chips (`.st`) on a project card in `web/templates/projects.html`. The home row is `.tally` in the sketches and in the build.
- **The sketch stylesheet is temporary.** `docs/sketches/sketch.css` repeats the values of `worca.css` so the sketches open as plain files. It also names sizes (`--rule`, `--ring`, `--radius`, `--radius-s`, `--head`, `--num-col`, `--tile-min`) that `worca.css` does not name yet; the build tickets add them there. It is a second copy by necessity and goes, with the sketches, when the build tickets #131, #132 and #133 land. Until then a value changed in `worca.css` is changed there too. `--warn`, `--big` and `--page` are named values in `worca.css` already.
- Keyboard and small screens: skip link stays; at 360 px everything is one column; all links reachable by keyboard.

## 4. Information first

- Every number and state is **read live** from its source when the page is made. Nothing is typed in or cached by hand.
- Every page shows an **age line**: "Updated 12:04:31 · 8 s ago". Each count and each ticket line shows when it last changed ("3 h ago").
- Pages that move (home, queue) **refresh themselves** every 30 seconds, and the age line counts up between refreshes. If a read fails, the old value stays and the line says in red "Cannot read forge: 4 min old". A failed read is never shown as zero.
- Refresh keeps the scroll place and the keyboard focus. (A whole-page `meta refresh` loses both; the build ticket for the queue picks the way, within this rule.)
- The wiki must be **fast**: the tree is made from a list of paths only, each page loads when opened. The tree itself shows how old its list is.
- Nothing is decoration: no icon, image, border or colour that carries no information. An empty state says what is empty and why ("Nothing waits for you. Checked 12:04.").

## 5. What follows

After the owner's yes: #131 home, #132 queue, #133 wiki, then the header and the repeating parts in `worca.css`, then the other pages. Each is reviewed against the sections above. Open for the owner: the 24-hour limit for "stuck", and the 30-second refresh.
