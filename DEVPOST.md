# Devpost submission text (Codegeist 2026)

**Name:** Decision Guard
**Tagline:** Your PR is about to undo a decision your team already made. Decision Guard tells you before merge.
**Category:** Apps for Software Teams
**Bonus prizes:** Best Agents - Rovo/Assignable agents (rovo:agent + 2 rovo actions)

- Demo video: https://youtu.be/AF7P_R2RNOU

## Inspiration
Teams write decisions down (ADRs, Confluence pages) and then forget them. Six months later someone "simplifies" the code
back into the exact bug the decision was written to prevent. The reviewer doesn't remember either. The context exists in
Confluence and Jira; it just isn't in front of anyone at the moment of the change.

## What it does
- On every pull request, a CI step sends the diff to Decision Guard. It works out which functions and modules changed,
  finds the decision pages and open Jira issues about them, and posts one comment with links. No match, no comment.
- In Rovo chat, the Decision Guard agent answers "why is this code like this?" and "check this diff", citing the pages.

Demo: a PR that "simplifies" `compute_tax` to a flat 18% and rounds each line. Decision Guard flags ADR-003 (rates must come
from the region table, after two EU invoice incidents) and ADR-007 (round only at display time), plus the two open bugs on
that code. In Rovo, the agent explains both and suggests keeping the region lookup.

## How we built it
- Forge app with a `rovo:agent`, two `action` modules, and a `webtrigger` for CI.
- Diff parsing and ranking in plain JavaScript, tested with node:test (6 tests).
- Confluence CQL search for decision pages, Jira JQL search for unresolved issues; `asUser` in Rovo, `asApp` + shared secret for CI.
- GitHub Actions workflow and Bitbucket Pipelines config included.

## Challenges
- Edits inside a function body don't name the function; the parser tracks the enclosing function from diff context.
- A Rovo chat opened from Confluence couldn't always get a user token for Jira; the app falls back to app permissions for that search.
- Keeping it quiet: results that mention none of the changed names are dropped, so the comment only appears when it matters.

## What's next
- Write links back into the Teamwork Graph so decisions, code and issues are connected for every agent.
- Expose the two actions over the Rovo MCP server for use from IDE agents.
- Learn which decisions are cited most and suggest new ADRs where teams keep tripping.

## Try it
- Source: https://github.com/ItzAditya43/decision-guard
- Live CI demo (real PR comment): https://github.com/ItzAditya43/decision-guard-demo/pull/1
- Install link: see INSTALL_LINK.txt (Jira + Confluence)

## Built with
Atlassian Forge, Rovo, Jira, Confluence, JavaScript, Node.js, GitHub Actions, Bitbucket Pipelines
