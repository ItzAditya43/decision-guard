// Decision Guard actions for the Rovo agent.
// Each action takes inputs chosen by Rovo, searches Confluence (decision pages)
// and Jira (open issues) as the current user, and returns plain text/markdown to the agent.
import api, { route } from '@forge/api';
import { parseDiff, searchTerms, cqlFor, jqlFor, rank, formatComment } from './analyze';

// Rovo actions run for a signed-in user (asUser, respects their permissions).
// The CI webtrigger has no user, so it runs asApp and only sees what the app may see.
const client = as => (as === 'app' ? api.asApp() : api.asUser());

// Call a product API as the user; if the user token is unavailable in this context
// (e.g. a Jira search started from Confluence's Rovo chat), retry as the app.
async function call(product, as, path) {
  const method = product === 'jira' ? 'requestJira' : 'requestConfluence';
  try {
    return await client(as)[method](path);
  } catch (e) {
    if (as === 'app') throw e;
    console.warn(`${product} call as user failed (${e.message}); retrying as app`);
    return api.asApp()[method](path);
  }
}

// Confluence search: decision pages (ADRs, pages labelled "decision") mentioning any term.
async function findDecisions(terms, as = 'user') {
  const cql = cqlFor(terms);
  if (!cql) return [];
  const res = await call('confluence', as, route`/wiki/rest/api/search?cql=${cql}&limit=20`);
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
async function findIssues(terms, as = 'user') {
  const jql = jqlFor(terms);
  if (!jql) return [];
  const res = await call('jira', as, route`/rest/api/3/search/jql?jql=${jql}&fields=summary,status,description&maxResults=20`);
  if (!res.ok) { console.warn('jira search failed', res.status, await res.text()); return []; }
  const body = await res.json();
  // Issue "self" links point at api.atlassian.com; ask Jira for the human-facing site URL.
  const info = await call('jira', as, route`/rest/api/3/serverInfo`);
  const base = info.ok ? (await info.json()).baseUrl : (body.issues?.[0]?.self || '').split('/rest/')[0];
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
  console.log('checkChange called, diff chars:', (payload.diff || '').length);
  const changes = parseDiff(payload.diff || '');
  if (!changes.length) return 'I could not read any changed files from that diff. Paste a unified diff (git diff output).';
  const terms = searchTerms(changes);
  const [decisions, issues] = await Promise.all([findDecisions(terms).catch(e => (console.error(e), [])), findIssues(terms).catch(e => (console.error(e), []))]);
  return formatComment({ changes, decisions, issues })
    || `No past decisions or open issues mention ${terms.slice(0, 6).join(', ')}. Nothing to flag.`;
}

// Action: "why is this code like this?". Input: a function, class, file or module name.
export async function explainCode(payload) {
  console.log('explainCode called for:', payload.name);
  const name = (payload.name || '').trim();
  if (!name) return 'Tell me which function, class, file or module you mean.';
  const terms = [name.replace(/\.\w+$/, '').split('/').pop()];
  const [decisions, issues] = await Promise.all([findDecisions(terms).catch(e => (console.error(e), [])), findIssues(terms).catch(e => (console.error(e), []))]);
  if (!decisions.length && !issues.length) return `I found no decision pages or open issues about ${name}.`;
  const lines = [];
  decisions.slice(0, 5).forEach(d => lines.push(`Decision: ${d.title} (${d.date}) ${d.url}\n  ${d.excerpt.slice(0, 300)}`));
  issues.slice(0, 5).forEach(i => lines.push(`Open issue: ${i.key} ${i.title} [${i.status}] ${i.url}`));
  return lines.join('\n');
}

// Webtrigger for CI (GitHub Actions / Bitbucket Pipelines): POST {"diff": "..."} with header
// x-decision-guard-secret. Returns {"comment": markdown|null}; the pipeline posts it on the PR.
export async function webCheck(request) {
  const json = (statusCode, obj) => ({ statusCode, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(obj) });
  const secret = request.headers?.['x-decision-guard-secret']?.[0];
  if (!process.env.DG_SECRET || secret !== process.env.DG_SECRET) return json(401, { error: 'bad secret' });
  let diff = '';
  try { diff = JSON.parse(request.body || '{}').diff || ''; } catch { return json(400, { error: 'body must be JSON {"diff": "..."}' }); }
  const changes = parseDiff(diff);
  if (!changes.length) return json(200, { comment: null, reason: 'no changed files in diff' });
  const terms = searchTerms(changes);
  const [decisions, issues] = await Promise.all([findDecisions(terms, 'app'), findIssues(terms, 'app')]);
  return json(200, { comment: formatComment({ changes, decisions, issues }), terms, decisions: decisions.length, issues: issues.length });
}
