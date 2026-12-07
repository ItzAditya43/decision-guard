// Runs Decision Guard's searches against the live dev site with the API token (same queries the Forge actions make).
const fs = require('fs'); const a = require('../src/analyze');
const env = Object.fromEntries(fs.readFileSync(__dirname + '/../.env', 'utf8').trim().split('\n').map(l => l.split(/=(.*)/s).slice(0, 2)));
const B = 'https://' + env.ATLASSIAN_SITE, H = { Authorization: 'Basic ' + Buffer.from(env.FORGE_EMAIL + ':' + env.FORGE_API_TOKEN).toString('base64'), Accept: 'application/json' };
const diff = fs.readFileSync(__dirname + '/sample.diff', 'utf8');
(async () => {
  const changes = a.parseDiff(diff), terms = a.searchTerms(changes);
  const c = await (await fetch(`${B}/wiki/rest/api/search?cql=${encodeURIComponent(a.cqlFor(terms))}&limit=20`, { headers: H })).json();
  const decisions = a.rank((c.results || []).map(r => ({ title: r.content?.title || r.title, excerpt: (r.excerpt || '').replace(/@@@\w*@@@/g, ''), url: (c._links?.base || '') + (r.url || ''), date: (r.lastModified || '').slice(0, 10) })), terms);
  const j = await (await fetch(`${B}/rest/api/3/search/jql?jql=${encodeURIComponent(a.jqlFor(terms))}&fields=summary,status,description&maxResults=20`, { headers: H })).json();
  const issues = a.rank((j.issues || []).map(i => ({ key: i.key, title: i.fields.summary, excerpt: JSON.stringify(i.fields.description || ''), status: i.fields.status?.name, url: `${B}/browse/${i.key}` })), terms);
  console.log('terms:', terms.join(', '), '| confluence raw:', (c.results || []).length, c.message || '', '| jira raw:', (j.issues || []).length, j.errorMessages || '');
  console.log(a.formatComment({ changes, decisions, issues }) || 'NOTHING FOUND');
})();
