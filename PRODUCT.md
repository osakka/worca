# Worca: Work Force Orchestrator

## Mission
DRAFT, to be written with the owner. Let one person run an organisation of AI staff that builds real products, keeping full control while
the staff work on their own.

## Vision
DRAFT, to be written with the owner. Adding a person to the organisation is one entry in one file. Every member has a name, a role and
a personality, works through the same forge and chat as people do, and is visible under its own name. Any language model can be a
member, as long as it speaks MCP.

## Non-goals
- No tracker, board or database of its own: the forge holds the work, chat holds the conversation, metrics hold the numbers.
- No web page of its own: the forge, chat and the metrics dashboards are the views.
- No private memory in members: what a role knows is written in the product's repositories and tickets.
- No member holds a credential or calls a system directly: every system is reached through MCP tools.
- No second source of truth: the organisation file is the only place a member, role or product is defined.
- No site details in this repository: names, addresses and secrets belong to the site that runs Worca.

## Parts (planned; most exist today in a site repository and move here)
| part | does |
|---|---|
| organisation file format | products, roles, members; checked before use |
| generator | organisation file -> directory users, forge teams, chat accounts, deployments |
| dispatcher | starts a ready ticket's job as its assigned member; lands a change after QA; posts state changes to chat |
| runner | runs one member's job on its engine, in a private scratch clone |
| MCP server | the members' only way to the forge, git changes and chat; acts as the member; refuses tools outside the role |
| manifesto and role files | how every member works and talks; how each role works |
| stand-ins and tests | a fake forge, chat server and model, so everything is proven without the real ones |

## How a change is checked
`tests/run`: every suite against the stand-ins (forge, chat server, model); no real service is touched. A change lands only with all
suites passing. Needs the hibr `mcp` program (MCP_CMD, or `mcp` on PATH).

Written in hibr. Packaged as a Cix recipe.
