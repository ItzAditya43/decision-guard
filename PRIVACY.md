# Decision Guard privacy policy

Decision Guard runs entirely on Atlassian Forge.

- It reads Confluence pages and Jira issues through Atlassian's APIs only when a user asks the agent or a CI pipeline calls it.
- It does not store any page content, issue content, code, diffs or personal data. Nothing is cached or kept after a request finishes.
- It sends no data outside Atlassian. The CI web trigger returns its result only to the pipeline that called it.
- Rovo actions run with the requesting user's permissions, so users only see content they already have access to.

Contact: https://github.com/ItzAditya43
