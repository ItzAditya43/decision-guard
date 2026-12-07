"""Seed the dev site with a demo payments team: decision pages (Confluence) + open issues (Jira).
Reads ../.env; never prints the token. Safe to re-run (skips what exists)."""
import os, json, requests, pathlib
env = dict(l.split('=', 1) for l in (pathlib.Path(__file__).parent.parent / '.env').read_text().split() if '=' in l)
S = requests.Session(); S.auth = (env['FORGE_EMAIL'], env['FORGE_API_TOKEN'])
S.headers.update({'Accept': 'application/json', 'Content-Type': 'application/json'})
B = 'https://' + env['ATLASSIAN_SITE']

def ok(r):
    if r.status_code >= 300: print('ERR', r.status_code, r.text[:300])
    return r

me = ok(S.get(B + '/rest/api/3/myself')).json()['accountId']

# --- Confluence space + decision pages
if S.get(B + '/wiki/rest/api/space/PAY').status_code != 200:
    ok(S.post(B + '/wiki/rest/api/space', json={'key': 'PAY', 'name': 'Payments Team'}))
PAGES = [
  ('ADR-003: Tax rates come from the region table, never hard-coded',
   '<p><strong>Status:</strong> Accepted, 12 Oct 2026.</p><p><strong>Decision:</strong> <code>compute_tax</code> in <code>billing/invoice.py</code> must read the rate from <code>get_rate(region)</code>. Hard-coding 0.18 broke EU invoices twice (incidents INC-41, INC-52).</p><p><strong>Consequence:</strong> any change to invoice tax logic needs a region test.</p>'),
  ('ADR-007: Round totals only at display time',
   '<p><strong>Status:</strong> Accepted, 3 Nov 2026.</p><p><strong>Decision:</strong> keep full precision through the invoice pipeline; <code>round_total</code> is only called by the PDF/email renderer. Rounding per line item caused 1-paisa mismatches with the bank settlement file.</p>'),
  ('Decision: payment gateway retries',
   '<p><strong>Status:</strong> Accepted, 20 Sep 2026.</p><p><code>charge_card</code> retries at most 2 times with an idempotency key. More retries caused double charges during the August gateway outage.</p>'),
  ('Decision: coupons apply before tax',
   '<p><strong>Status:</strong> Accepted, 28 Oct 2026, agreed with Finance.</p><p><code>applyCoupon</code> in <code>web/cart.js</code> must run before tax is computed, so tax is charged on the discounted price (legal requirement).</p>'),
  ('Team offsite notes', '<p>Food, venue, agenda. Nothing about code.</p>'),
]
for title, html in PAGES:
    ex = S.get(B + '/wiki/rest/api/content', params={'spaceKey': 'PAY', 'title': title}).json().get('results')
    if ex: continue
    r = ok(S.post(B + '/wiki/rest/api/content', json={'type': 'page', 'title': title, 'space': {'key': 'PAY'},
           'body': {'storage': {'value': html, 'representation': 'storage'}}}))
    if r.ok and title != 'Team offsite notes':
        ok(S.post(B + f"/wiki/rest/api/content/{r.json()['id']}/label", json=[{'prefix': 'global', 'name': 'decision'}]))

# --- Jira project + open issues
if S.get(B + '/rest/api/3/project/PAY').status_code != 200:
    ok(S.post(B + '/rest/api/3/project', json={'key': 'PAY', 'name': 'Payments', 'leadAccountId': me,
        'projectTypeKey': 'software', 'projectTemplateKey': 'com.pyxis.greenhopper.jira:gh-simplified-kanban-classic'}))
types = ok(S.get(B + '/rest/api/3/issue/createmeta/PAY/issuetypes')).json().get('issueTypes', [])
tid = next((t['id'] for t in types if t['name'] in ('Bug', 'Task')), types[0]['id'] if types else None)
ISSUES = [
  ('compute_tax returns wrong amount for EU reverse-charge invoices', 'Customers in DE see VAT added on B2B invoices. See ADR-003. Area: billing/invoice.py'),
  ('Settlement file mismatch of 1 paisa on multi-line invoices', 'round_total called too early in invoice pipeline?'),
  ('applyCoupon allows stacking two coupons', 'web/cart.js applyCoupon does not check existing coupon.'),
  ('Update office wifi password', 'Not code.'),
]
have = {i['fields']['summary'] for i in S.get(B + '/rest/api/3/search/jql', params={'jql': 'project=PAY', 'fields': 'summary', 'maxResults': 50}).json().get('issues', [])}
for s, d in ISSUES:
    if s in have: continue
    ok(S.post(B + '/rest/api/3/issue', json={'fields': {'project': {'key': 'PAY'}, 'summary': s, 'issuetype': {'id': tid},
        'description': {'type': 'doc', 'version': 1, 'content': [{'type': 'paragraph', 'content': [{'type': 'text', 'text': d}]}]}}}))
print('seeded')
