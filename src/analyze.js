// Core logic for Decision Guard. No Forge APIs here, so it runs and tests offline.

const SYMBOL_PATTERNS = [
  /\bfunction\s+([A-Za-z_$][\w$]*)/,                       // JS function
  /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/, // JS arrow
  /\bclass\s+([A-Za-z_$][\w$]*)/,                          // JS/TS/Python/Java class
  /^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)/,                 // Python
  /^(?!\s*(?:return|new|else|throw|await)\b)\s*(?:public|private|protected|static|\s)*[\w<>\[\]]+\s+([a-z]\w*)\s*\([^;]*\)\s*\{?\s*$/, // Java/C#
  /^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)/,            // Go
];

function symbolIn(line) {
  for (const re of SYMBOL_PATTERNS) {
    const m = line.match(re);
    if (m && !['if', 'for', 'while', 'switch', 'return', 'catch'].includes(m[1])) return m[1];
  }
  return null;
}

// Parse a unified diff into [{file, symbols:Set, added, removed}]
function parseDiff(diff) {
  const files = [];
  let cur = null;
  let enclosing = null; // last function/class seen above the current line (context or changed)
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      const path = line.slice(4).replace(/^b\//, '').trim();
      if (path === '/dev/null') { cur = null; continue; }
      cur = { file: path, symbols: new Set(), added: 0, removed: 0 };
      enclosing = null;
      files.push(cur);
    } else if (!cur || line.startsWith('--- ')) {
      continue;
    } else if (line.startsWith('@@')) {
      // hunk header often carries the enclosing function: "@@ -1,3 +1,4 @@ def foo():"
      const ctx = line.replace(/^@@[^@]*@@\s?/, '');
      const s = ctx && symbolIn(ctx);
      enclosing = s || null;
      if (s) cur.symbols.add(s);
    } else if (line.startsWith('+') || line.startsWith('-')) {
      line[0] === '+' ? cur.added++ : cur.removed++;
      const s = symbolIn(line.slice(1));
      if (s) { cur.symbols.add(s); enclosing = s; }
      else if (enclosing && /^[+-]\s/.test(line)) cur.symbols.add(enclosing); // indented change inside a function
    } else if (line.startsWith(' ')) {
      const s = symbolIn(line.slice(1));
      if (s) enclosing = s;
      else if (/^ \S/.test(line)) enclosing = null; // back at top level
    }
  }
  return files.map(f => ({ ...f, symbols: [...f.symbols] }));
}

// Search terms: symbols plus the module name of each file (e.g. "billing" from src/billing/invoice.py)
function searchTerms(changes) {
  const terms = new Set();
  for (const c of changes) {
    c.symbols.forEach(s => s.length > 2 && terms.add(s));
    const parts = c.file.split('/');
    const base = parts.pop().replace(/\.\w+$/, '');
    if (!['index', 'main', 'utils', '__init__'].includes(base)) terms.add(base);
    const dir = parts.filter(p => !['src', 'lib', 'app', 'test', 'tests'].includes(p)).pop();
    if (dir) terms.add(dir);
  }
  return [...terms];
}

const q = t => `"${t.replace(/"/g, '')}"`;
const cqlFor = terms => terms.length
  ? `type = page AND (${terms.map(t => `text ~ ${q(t)}`).join(' OR ')}) AND (label = "decision" OR title ~ "decision" OR title ~ "ADR")`
  : null;
const jqlFor = terms => terms.length
  ? `statusCategory != Done AND (${terms.map(t => `text ~ ${q(t)}`).join(' OR ')}) ORDER BY updated DESC`
  : null;

// Rank found items by how many terms they mention; drop zero-hit noise.
function rank(items, terms) {
  return items
    .map(it => {
      const hay = `${it.title} ${it.excerpt || ''}`.toLowerCase();
      const hits = terms.filter(t => hay.includes(t.toLowerCase()));
      return { ...it, hits };
    })
    .filter(it => it.hits.length)
    .sort((a, b) => b.hits.length - a.hits.length || (b.date || '').localeCompare(a.date || ''));
}

function formatComment({ changes, decisions, issues }) {
  if (!decisions.length && !issues.length) return null; // stay quiet when nothing relevant
  const touched = changes.flatMap(c => c.symbols.length ? c.symbols.map(s => `\`${s}\``) : [`\`${c.file}\``]);
  const out = [`**Decision Guard**: this PR touches ${[...new Set(touched)].slice(0, 6).join(', ')}.`, ''];
  if (decisions.length) {
    out.push('**Past decisions about this code**');
    decisions.slice(0, 5).forEach(d => out.push(`- [${d.title}](${d.url})${d.date ? ` (${d.date})` : ''}: mentions ${d.hits.join(', ')}`));
    out.push('');
  }
  if (issues.length) {
    out.push('**Open issues on this code**');
    issues.slice(0, 5).forEach(i => out.push(`- [${i.key}](${i.url}) ${i.title} (${i.status})`));
    out.push('');
  }
  out.push('_Ask the Decision Guard agent in Rovo "why is this code like this?" for details._');
  return out.join('\n');
}

module.exports = { parseDiff, searchTerms, cqlFor, jqlFor, rank, formatComment };
