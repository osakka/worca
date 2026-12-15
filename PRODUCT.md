# Worca: Work Force Orchestrator

## Mission
Worca is the staff portal of the organisation. It lets one person run an organisation of AI staff that builds real products, keeping
full control while the staff work on their own.

## Vision
Adding a person to the organisation is one entry in one file. Every member has a name, a role and a personality, works through the
same forge and chat as people do, and is visible under its own name. Any language model can be a member, as long as it speaks MCP.

The portal is one place to see and run all of it: the work, the conversation, the numbers, the organisation, and the company
documentation (the company wiki). Worca is also reachable through MCP, so every member can search it by default, and each member sees
the tools its role allows. It should be amazing to use: snazzy to look at and right every time.

## Raise the bar
A reviewer can check each line against the running portal and its code:
- Nothing is typed in that can be read from the running system.
- Nothing is fixed in the code that the owner might want to change. Names, limits, texts, order, colours and periods are settings,
  each in one place, and changed in the portal.
- Every page is live (see #109).
- Every number leads to what it counts.
- A page says when its data is from, and when it has lost the connection.
- It works on a phone.
- It is fast.

How members and changes are held to account is in the WOW (#97). This file does not repeat it.

## Non-goals
- No tracker, board or database of its own: the forge holds the work, chat holds the conversation, metrics hold the numbers.
- The portal shows the forge, chat, the metrics and the organisation file, and changes them at their source. It keeps no copy and no
  database of its own.
- No hidden memory in members: each member's memory is its own, kept by Worca and reached through MCP, and never hidden from the owner
  (docs/direction.md, Identities; not built yet). What a product knows is still written in its repositories and tickets.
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
| `WOW.md` and role files | how every member works and talks (the WOW, for every product); how each role works |
| stand-ins and tests | a fake forge, chat server and model, so everything is proven without the real ones |

## How a change is checked
`tests/run`: every suite against the stand-ins (forge, chat server, model); no real service is touched. A change lands only with all
suites passing. Needs the hibr `mcp` program (MCP_CMD, or `mcp` on PATH).

Written in hibr. Packaged as a Cix recipe.
