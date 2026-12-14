# Changelog

Newest first. One entry per meaningful change, with the ticket.

## 2026-12-14

- #211: Follow-up of #204: pin the mention-to-answer flow and the direct-room case, and re-run the suites. I added the missing 500 case for item 3. Every case from 77 passes on the box. The other suites were not run, and the full agents suite still fails case 38.  - **Item 3:** The decision is "the job still runs, whatever the status." It lives in the failure branch of `chat_room_head` (`agents/dispatch`), which every chat job goes through, so I made no code change. The doc now names that function. It also lists both pinning cases: the 403 one and the new 500 one. - **New case:** `77 1 a room whose r [cut]

## 2026-12-13

- #244: Usage against quota for every engine, even when unlimited. The rework is in the files, but I could not run any test. The run tool failed with "session ended", then with "all 6 boxes busy". Please run `hibr agents/tests/run 244`, then all four suites.  - **Empty `engine` label (review point 1):** I think this finding is wrong. `job_engine` already writes the member's engine into the job file when it is queued (`queue_job` and `queue_chat` both call it), and `jb_jl` reads it from there. New test 244 checks `engine="claude"` on the four token series. Every [cut]
- #237: Follow-up to #234: one long line in delegation.md, and proof that the new case fails without the fix. I confirmed that the new case fails without the fix. I could not run the suite after restoring the fix, so I have no run showing the new case passing again, and none showing the three failures on main.  - **Mutation proof:** With `:-` changed to `-` on `agents/dispatch` line 219, `hibr agents/tests/run 224` exited 1 with `145 passed, 4 failed`. The failing line was "224 an empty pm_idle_minutes uses the default and wakes the idle project". The check "the test config now holds the empty pm_idle_m [cut]
- #242: a ticket labelled `agent:owner` only because "QA approved, it waits for the owner to land" is landed on the next dispatcher pass once its project no longer needs the owner (`owner_lands` false, e.g. the product changed to `lands: qa`): it is set `agent:approved` and landed as a fresh QA approval is (`land_approved`, now shared with the `agent:approved` branch). It is told apart by its last comment, the dispatcher's own text, now kept once as `JB_WAITS_LAND` in `agents/jobs.lib`; a ticket with `needs:owner`, or waiting for any other reason, is left to `owner_step`. Test: agents case 242.
- #241: fix for #231: the runtime requirement in the worca recipes is `package "hibr-mcpc"` (the package that ships `lib/mcpc.hibr`), not `"mcp"`, which has no recipe, so no release from 0.2.128 on could be installed. Changed in `worca@0.2.127` to `0.2.134`. The dispatcher writes the next recipe from the newest one (`agents/dispatch`), so the line has no other source. Item 2 (the release gate refusing unknown runtime packages) is #238.

- #243: follow-up to #233 (items 1 and 2). The release derivation is tested on a fixture recipe folder with a known newest recipe (`web/tests/frame-release`, web case 243), not on the folder the page reads. The full release rule is only in `docs/design.md`; the #233 entry links to it. The footer check of case 233 is unchanged. Items 3 and 4 are not part of this change.
- #232: follow-up to #227: the `wc_org` header in `web/core.lib` carries one sentence per line. Comment wrapping only; no behaviour change.
- #233: one page frame for the whole portal. `web/templates/header.html` and `footer.html` are joined around every page at start-up; no page template has its own `<header>`, `<nav>`, `<footer>` or document wrapper, and the old per-page copies ("Organisation, Chart ...") are gone, with no alias. The menu is one list, `WC_MENU` in `web/core.lib` (name, link, pages that mark it current; a `-` entry is a child, shown in its parent's drop-down; names and links are escaped with `wc_js`); the current page is marked with `aria-current`. Every page has the search box, a light/dark toggle (`web/static/frame.js`, remembered in `localStorage`) and a footer with the Worca release, the organisation's commit and the link to `WOW.md`. The colours are written once, as `light-dark()` pairs in `web/static/worca.css`, which follow `prefers-color-scheme` until the toggle is used. The release rule is in [docs/design.md](docs/design.md) (One page frame). Nothing writes a RELEASE file, and none is read. The commit is `org_get`'s `version`. Every page's `<main>` has `id="main"` for the skip link. Tests: web case 233 (no own header/nav/footer in a template, the same menu on every page, toggle, search and footer on every page, the release in the rendered footer). Case 2 of web/tests/run was already failing on main and is left as it is.

- #240: follow-up to #239 (items 1 and 3). `web/serve` says `organization is set, so table is needed too ...` also on `--check` and at start-up, from one check before the `--check-shape` branch (it was only in that branch). `docs/design.md` and this file no longer call step two "the release after 0.2.127", since 0.2.128 and 0.2.129 exist; the version is not decided. Item 2 (web case 2 fails on main) waits for #233. Tests: web case 240.
- #239: follow-up to #231 (items 2 and 3). `docs/design.md` and this file name release 0.2.127 instead of "the release after 0.2.127" for step one. `web/serve` with `organization` and no `table` now says that the two settings are needed together (`organization is set, so table is needed too ...`), not only "table must be an absolute path (unset)". Tests: web case 239.
- #231: fix for #221, which crash-looped the portal (the image had no `lib/mcpc`, and the site had no `site_tools` yet). Ships in 0.2.127.
  - The worca package recipe declares `package "mcp"` under runtime requires, so `lib/mcpc` is in the image.
  - Step one of two: `web/serve` without `site_tools` but with `organization` and `table` works from those files and prints `warning: site_tools is not set ...`; with neither it still refuses and names `site_tools.url`. The requirement comes in a later release than 0.2.127 (its version is not decided).
  - Tests: web case 231.
- #234: follow-up to #229: an empty `pm_idle_minutes` in projects.json now means the default (30); before, the empty string was an arithmetic error and the project manager was never woken. The comment in `agents/dispatch` and the paragraph in `docs/delegation.md` are wrapped one sentence per line. Tests: dispatcher case 224.
- #223: `org/tests/run` holds the Documentation Map in `CLAUDE.md` and the documents (every `.md` file and every `README`) to each other both ways: a document with no row fails, and a row that names a missing file, directory or pattern match fails. Tests: org cases "Documentation Map".
- #224: the dispatcher wakes a project's manager when the project has free places and open tickets that do not wait on the owner, at most every `pm_idle_minutes` (projects.json, default 30); the reason reads "N places free, M open tickets". Before, a board with nothing in the flow was never woken. Tests: dispatcher case 224.
- #227: follow-up to #225: the `org/table` refusal case sits in its own section in `web/tests/run`, the `wc_org` header is wrapped, and the portal sentence in `docs/design.md` is its own bullet. No behaviour change.
- #229: follow-up to #224: the idle timer of a project is set only after a good read of its tickets, so a failed read is tried again on the next pass; the dispatcher refuses to start when `pm_idle_minutes` is not a whole number of minutes, 1 or more (it read as 0 and woke the project manager on every pass); case 224 says how it ages the timer; the long line in `docs/delegation.md` is wrapped. Tests: dispatcher case 224.
- #225: follow-up to #221.
  - `web/tests/run` builds its refresh configs with one helper (`conf_refresh`) and names its section checks for what they test.
  - New case: `org/table` refuses a file that fails `org/check`.
  - The `wc_org` and `docs/design.md` text no longer speak of a file source for the portal.
  - Tests: web case 225.
- #221: **breaking.** The portal takes the organisation and its table from site-tools only (`org_get`, `part=web`).
  - Its config must set `site_tools` (`url`, `key_file`) and `keep`.
  - The settings `organization` and `table` (file paths) are gone, with no alias.
  - `web/serve` (`--check`, `--check-shape`) refuses a config without `site_tools.url`, saying that the organisation comes from site-tools.
  - Before restarting a portal: remove those two settings and add `site_tools` and `keep`.
  - Tests: web case 221.
- #214: `CLAUDE.md` holds the Documentation Map (every document, its job, its mutability rule) and the test commands.
- #196: `web/tests/run` writes the stand-in forge's failure marker through one helper, `forge_fails`.
- #178: the member page says `none` for empty products and skills and `nobody` for an empty team, labels the team `Direct reports`, shows the team as list items, and says `cannot be read: REASON` when the forge cannot give the notes file. Tests: web cases 178.
- #176: the member page shows a picture (the `portrait` of the organisation file, else the initials), links to the team, shows the member's notes file as escaped text with a link to its history, and says why when there are no notes. Tests: web cases 176.
- #207: the strict-vars check in the dispatcher tests reads only the output of its own pass. Test: dispatcher case 205.
- #207: a test pins that `last_is_stale` reads the dispatcher's last comment. Test: dispatcher case 207.
- #207: the long line in the project manager handbook is wrapped.
- #205: the dispatcher takes an `agent:ready` it set itself after the owner's word or a conflict redo (`last_is_stale` reads the dispatcher's own last comment). Test: dispatcher case 205.
- #205: `ow_re`, `ow_nc` and `ow_tail` are local in `pass_step` (strict vars). Test: dispatcher case 205.
- #205: the answer of `ticket_ready` names `per_project`, the tickets in the flow and the free places, and the project manager handbook says to read them there.
- #202: `agents/release-check` now passes on the `warning:` lines of `org/check` when it accepts the site file, so a handbook warning reaches the ticket (before, they were dropped). The header of `org/check` says it prints `warning:` lines. Tests: org case 202, dispatcher case 202.
- #201: `org/check` prints a `warning:` line, and still passes, when a role's handbook tells it to use a tool its `may` does not hold (before, the file was refused).
