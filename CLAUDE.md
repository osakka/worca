# CLAUDE.md: how to work on Worca

Worca creates and runs an organisation of AI staff (dispatcher, runner, MCP tools, chat, web portal) working through a forge under one
owner's control. What it is: [PRODUCT.md](PRODUCT.md). How it works: [docs/design.md](docs/design.md).

The rules of work are in [WOW.md](WOW.md). They come first; this file adds only what is specific to Worca and never restates them.

## Documentation Map

Every document has one row. A document with no row is not allowed, and a row never names a missing file.

| Document | Job | Changes |
|---|---|---|
| `README.md` | Front door: what Worca is, links out | When a top-level capability or link appears; never carries status tables |
| `CLAUDE.md` | How to work here, and this map | When a rule, a command or a document changes |
| `WOW.md` | The one set of rules for every project | Only by the owner |
| `docs/direction.md` | The owner's direction: every decision, dated, with its ticket and how far it is built; read first, and it wins over any other document | When the owner decides something, or a direction's ticket is live |
| `PRODUCT.md` | What the product is and is not: mission, vision | When the owner changes the product's direction |
| `CHANGELOG.md` | What changed, newest first, one entry per change with its ticket | By the dispatcher, in the commit that lands the change (`docs/design.md`, Landing and the changelog); never by hand |
| `docs/design.md` | How Worca works and where each fact lives | When the mechanism it describes changes |
| `docs/plan.md` | What to build, in what order, and how each step is proven | As steps are decided or land |
| `docs/flow.md` | How a ticket moves through the dispatcher today | When the dispatcher's flow changes |
| `docs/delegation.md` | Who decides what, and where it goes when they cannot | When `agents/routing.json` or the rules change |
| `docs/workflows.md` | Design proposal for one way of working per kind of request | When the owner decides on it |
| `docs/portal-brief.md` | The brief every portal page is built and reviewed against | When the owner changes the brief |
| `docs/sketches/` | The portal sketches (`home.html`, `queue.html`, `wiki.html`, `projects.html`, `project.html`, `team.html`) and their `sketch.css` | With the brief |
| `agents/mcp-tools.md` | The agents' MCP tools (`site-tools`): roles, keys, tools | With `agents/site-tools.hibr` |
| `agents/tests/README` | What the forge stand-in copies from the real forge, and what is unchecked | When `agents/tests/stand-in-forge` changes |
| `roles/*.md` | One handbook per role, read by the runner through `org/guides` | When the role's way of working changes |

## Build and test

There is no build step. Each component has its own suite; run it with `hibr`:

- `hibr agents/tests/run` (dispatcher, runner, MCP tools): one call runs the whole agents suite. Its ten parts (`PLAN` at the top of `agents/tests/run`, the one list of which case is in which part) run side by side, it adds up their totals and names every check that no part ran. On a test box it takes about 10 to 16 minutes, inside the run tool's default limit (the site's `test_max_seconds`). `--part=K/10` runs one part, for looking into a failure; reviews run the whole suite in one call (`agents/suites.json`).
- `hibr chat/tests/run`
- `hibr org/tests/run`
- `hibr web/tests/run`

A filter runs only matching cases: `hibr agents/tests/run 205`. Run the suites the change touches before handing in a change. The one map from a repository and its paths to suites is `agents/suites.json`; `hibr agents/suites --repo=OWNER/NAME PATH...` prints the suites for the paths you changed in that repository (Worca is `itdlabs/worca`). In Worca a path the map does not name, or a change to the map, runs all four; a docs-only change runs the org suite. Another repository gets its own commands and never Worca's suites. The reviewer runs the same set and names it in the review.
