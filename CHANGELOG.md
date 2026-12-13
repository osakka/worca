# Changelog

Newest first. One entry per meaningful change, with the ticket.

## 2026-12-13

- #207: review notes of #205: the strict-vars check reads only the output of its own pass; a test pins that `last_is_stale` reads the dispatcher's last comment; the long line in the project manager handbook is wrapped. Tests: dispatcher cases 205 and 207.
- #205: the dispatcher takes an `agent:ready` it set itself after the owner's word or a conflict redo (`last_is_stale` reads the dispatcher's own last comment). Test: dispatcher case 205.
- #205: `ow_re`, `ow_nc` and `ow_tail` are local in `pass_step` (strict vars). Test: dispatcher case 205.
- #205: the answer of `ticket_ready` names `per_project`, the tickets in the flow and the free places, and the project manager handbook says to read them there.

- #202: `agents/release-check` now passes on the `warning:` lines of `org/check` when it accepts the site file, so a handbook warning reaches the ticket (before, they were dropped). The header of `org/check` says it prints `warning:` lines. Tests: org case 202, dispatcher case 202.
- #201: `org/check` prints a `warning:` line, and still passes, when a role's handbook tells it to use a tool its `may` does not hold (before, the file was refused).
