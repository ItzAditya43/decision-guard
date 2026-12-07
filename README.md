# Decision Guard

A Forge app for Jira and Confluence that stops teams from quietly undoing their own decisions.

When a pull request changes code, Decision Guard finds the Confluence decision pages (ADRs, pages labelled `decision`)
and the open Jira issues that mention the changed functions, files and modules, and posts one comment on the PR with links.
In Rovo chat, the **Decision Guard** agent answers "why is this code like this?" from the same sources.

## How it works
1. **Read the change.** `src/analyze.js` parses a unified diff: changed files, and the functions/classes touched
   (including edits inside a function body). Python, JavaScript/TypeScript, Java and Go.
2. **Search team context.** Builds a CQL query for decision pages and a JQL query for unresolved issues, then
   ranks results by how many of the changed names they mention, and drops unrelated hits.
3. **Report.** One PR comment, or a Rovo answer. Silent when nothing relevant is found.

## Pieces
| Part | Module | What it does |
|---|---|---|
| Rovo agent | `rovo:agent` `decision-guard` | Chat agent with two actions |
| Action | `action` `check-change` | Diff in, decisions + open issues out |
| Action | `action` `explain-code` | Function/file name in, the decisions behind it out |
| CI hook | `webtrigger` `pr-check` | Called by GitHub Actions or Bitbucket Pipelines with the PR diff; returns the comment |

Rovo actions run **as the user** (`asUser`), so people only see pages and issues they already have access to.
The CI web trigger has no user, runs **as the app**, and requires a shared secret header.

## Install
1. Install the app on your Jira + Confluence site (installation link on the Devpost page).
2. Label decision pages `decision` (or put "ADR"/"decision" in the title).
3. Ask the Decision Guard agent in Rovo chat.
4. For PR comments: copy `ci/decision-guard.yml` into `.github/workflows/` (or `ci/bitbucket-pipelines.yml`),
   and set the repository secrets `DG_URL` (web trigger URL) and `DG_SECRET`.

## Develop
```
npm test                     # core logic tests (node:test)
cd app && forge deploy && forge install
python3 demo/seed.py         # demo data: Payments space with 4 decisions, PAY project with issues
node demo/live_check.js      # run the same searches against a live site
```
