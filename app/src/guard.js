// Decision Guard actions for the Rovo agent.
// Each action takes inputs chosen by Rovo, searches Confluence (decision pages)
// and Jira (open issues) as the current user, and returns plain text/markdown to the agent.
import api, { route } from '@forge/api';
import { parseDiff, searchTerms, cqlFor, jqlFor, rank, formatComment } from './analyze';

// Confluence search: decision pages (ADRs, pages labelled "decision") mentioning any term.
async function findDecisions(terms) {
  const cql = cqlFor(terms);
  if (!cql) return [];
  const res = await api.asUser().requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=20`);
  if (!res.ok) { console.warn('confluence search failed', res.status, await res.text()); return []; }
  const body = await res.json();
  const items = (body.results || []).map(r => ({
    title: r.content?.title || r.title,
    excerpt: (r.excerpt || '').replace(/@@@\w*@@@/g, ''),
    url: `${body._links?.base || ''}${r.url || r.content?._links?.webui || ''}`,
    date: (r.lastModified || r.friendlyLastModified || '').slice(0, 10),
  }));
  return rank(items, terms);
}

// Jira search: unresolved issues mentioning any term.
async function findIssues(terms) {
  const jql = jqlFor(terms);
  if (!jql) return [];
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary,status,description&maxResults=20`);
  if (!res.ok) { console.warn('jira search failed', res.status, await res.text()); return []; }
  const body = await res.json();
  const base = (body.issues?.[0]?.self || '').split('/rest/')[0];
  const items = (body.issues || []).map(i => ({
    key: i.key,
    title: i.fields.summary,
    excerpt: JSON.stringify(i.fields.description || ''), // ADF as text, good enough for term matching
    status: i.fields.status?.name,
    url: `${base}/browse/${i.key}`,
  }));
  return rank(items, terms);
}

// Action: "check a change". Input: a unified diff (pasted, or from a PR).
export async function checkChange(payload) {
  const changes = parseDiff(payload.diff || '');
  if (!changes.length) return 'I could not read any changed files from that diff. Paste a unified diff (git diff output).';
  const terms = searchTerms(changes);
  const [decisions, issues] = await Promise.all([findDecisions(terms), findIssues(terms)]);
  return formatComment({ changes, decisions, issues })
    || `No past decisions or open issues mention ${terms.slice(0, 6).join(', ')}. Nothing to flag.`;
}

// Action: "why is this code like this?". Input: a function, class, file or module name.
export async function explainCode(payload) {
  const name = (payload.name || '').trim();
  if (!name) return 'Tell me which function, class, file or module you mean.';
  const terms = [name.replace(/\.\w+$/, '').split('/').pop()];
  const [decisions, issues] = await Promise.all([findDecisions(terms), findIssues(terms)]);
  if (!decisions.length && !issues.length) return `I found no decision pages or open issues about ${name}.`;
  const lines = [];
  decisions.slice(0, 5).forEach(d => lines.push(`Decision: ${d.title} (${d.date}) ${d.url}\n  ${d.excerpt.slice(0, 300)}`));
  issues.slice(0, 5).forEach(i => lines.push(`Open issue: ${i.key} ${i.title} [${i.status}] ${i.url}`));
  return lines.join('\n');
}
