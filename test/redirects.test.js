'use strict';

/**
 * The retired redirect posture (#254, owner decision 2026-08-10).
 *
 * The apex's legacy product-path 302s existed to keep pre-cutover
 * caller-held /manage/<token> and /intake/<token> links working. The
 * owners confirmed no such link needs honoring, so those rules are gone:
 * the apex serves marketing and /status/, and every product path is an
 * ordinary 404 here, exactly like any unknown path. These tests pin
 * that absence — a compatibility rule reappearing is a deliberate edit
 * here, not a leftover. The only rules allowed are the retired marketing
 * pages' 301s to the homepage (#1071).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RULES = fs.readFileSync(path.join(__dirname, '..', '_redirects'), 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
  .map((l) => { const [from, to, status, ...extra] = l.split(/\s+/); return { from, to, status, extra: extra.length }; });

const RETIRED_GROUPS = ['receptionist', 'operations', 'admin', 'manage', 'intake', 'intake-review', 'documents', 'demo'];

// Stale assertion rewritten (GitLab #1071, DJ 2026-12-13: "fix the 404 pages on the site"): the file
// used to carry no rules at all. Its intent, that no apex path is sent to the product, is kept: the only
// rules allowed now are the retired marketing pages' 301s to a homepage location. Written by an AI agent
// (Claude Code).
const RETIRED_MARKETING = {
  platform: '/#product', 'how-it-works': '/#agents', solutions: '/', resources: '/', company: '/',
};

test('the only rules are the retired marketing pages, each a 301 to the homepage (#1071)', () => {
  const expected = [];
  for (const [page, to] of Object.entries(RETIRED_MARKETING)) {
    expected.push({ from: `/${page}`, to, status: '301', extra: 0 }, { from: `/${page}/`, to, status: '301', extra: 0 });
  }
  assert.deepEqual(RULES, expected, 'each retired page and its trailing-slash form, and nothing else');
  for (const r of RULES) {
    assert.match(r.to, /^\/(#[a-z-]+)?$/, r.from + ' must land on the homepage, never off-site or in the product');
  }
});

test('every redirect anchor exists on the homepage (#1071)', () => {
  const home = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const to of new Set(Object.values(RETIRED_MARKETING))) {
    const anchor = to.split('#')[1];
    if (anchor) assert.match(home, new RegExp(`id="${anchor}"`), `index.html must keep id="${anchor}"`);
  }
});

test('no retired product path group has any rule — old apex product links 404 like any unknown path', () => {
  const sources = RULES.map((r) => r.from);
  for (const g of RETIRED_GROUPS) {
    assert.ok(!sources.some((s) => s === `/${g}/*` || s.startsWith(`/${g}/`) || s === `/${g}`),
      `/${g} must not be redirected — product surfaces live on app.guideherd.ai only`);
  }
});

test('the retirement decision is recorded in the file itself', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', '_redirects'), 'utf8');
  assert.match(text, /#254/, 'the file explains why no product path is redirected, so the next editor knows');
  assert.match(text, /2026-08-10/, 'with the decision date');
});
