const test = require('node:test');
const assert = require('node:assert');
const a = require('../src/analyze');

const DIFF = `diff --git a/src/billing/invoice.py b/src/billing/invoice.py
--- a/src/billing/invoice.py
+++ b/src/billing/invoice.py
@@ -10,6 +10,8 @@ def compute_tax(amount):
-    rate = 0.18
+    rate = get_rate(region)
+def round_total(x):
+    return round(x, 2)
diff --git a/web/cart.js b/web/cart.js
--- a/web/cart.js
+++ b/web/cart.js
@@ -1,2 +1,3 @@
+const applyCoupon = async (cart, code) => {
`;

test('parseDiff finds files and symbols', () => {
  const c = a.parseDiff(DIFF);
  assert.deepStrictEqual(c.map(x => x.file), ['src/billing/invoice.py', 'web/cart.js']);
  assert.deepStrictEqual(c[0].symbols.sort(), ['compute_tax', 'round_total']);
  assert.deepStrictEqual(c[1].symbols, ['applyCoupon']);
  assert.strictEqual(c[0].added, 3);
});

test('searchTerms include module names', () => {
  const t = a.searchTerms(a.parseDiff(DIFF));
  for (const x of ['compute_tax', 'invoice', 'billing', 'cart', 'web', 'applyCoupon']) assert.ok(t.includes(x), x);
});

test('queries are built and quoted', () => {
  assert.match(a.jqlFor(['invoice']), /text ~ "invoice"/);
  assert.match(a.cqlFor(['in"voice']), /"invoice"/);
  assert.strictEqual(a.jqlFor([]), null);
});

test('rank drops unrelated items', () => {
  const r = a.rank([{ title: 'ADR-7: tax rates per region', excerpt: 'compute_tax must use region' }, { title: 'Holiday party' }], ['compute_tax', 'invoice']);
  assert.strictEqual(r.length, 1);
  assert.deepStrictEqual(r[0].hits, ['compute_tax']);
});

test('comment is silent with nothing found, else lists links', () => {
  const changes = a.parseDiff(DIFF);
  assert.strictEqual(a.formatComment({ changes, decisions: [], issues: [] }), null);
  const md = a.formatComment({ changes, decisions: [{ title: 'ADR-7', url: 'u', date: '2026-10-12', hits: ['compute_tax'] }], issues: [{ key: 'PAY-12', url: 'v', title: 'Tax wrong for EU', status: 'In Progress' }] });
  assert.match(md, /ADR-7/); assert.match(md, /PAY-12/); assert.match(md, /`compute_tax`/);
});

test('changes inside a function body are attributed to it', () => {
  const d = `--- a/billing/invoice.py
+++ b/billing/invoice.py
@@ -1,8 +1,7 @@
 from billing.rates import get_rate
 
 
 def compute_tax(amount, region):
     """Tax."""
-    rate = get_rate(region)
-    return amount * rate
+    return round(amount * 0.18, 2)
 
 
 def invoice_total(lines, region):
`;
  const c = a.parseDiff(d);
  assert.deepStrictEqual(c[0].symbols, ['compute_tax']);
});
