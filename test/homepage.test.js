'use strict';
// GitLab #904 — the litigation-first homepage. These pins hold the claims the page makes to
// the product's evidence (owner instructions, DJ 2026-11-07: "do not advertise unimplemented
// functionality as live"), and the design's structure that a copy edit could silently lose.
//
// Evidence behind each claim pin (product repo, main at the time of writing):
//   Clio      creates a matter (under a "GuideHerd Intake" contact that staff reassign to the real
//             client), validated against a Clio trial tenant (rung 3); the client-creating adapter is
//             not yet live-validated (server/integrations/clio/clio-matter-provider.js).
//   Filevine  sign-in and account discovery only; no client or matter write path.
//   Orion     live client search (#831); writes held (standing authorization 4).
//   Lex       live for every customer firm in production since #905 (register entry 38; production
//             deployment:verify reports production-lex=composed at 4e9712e8), on Baseten only.
//   Drafting  off for every customer tenant in production (docs/operations/attorney-drafting.md).
// When any of these changes, change the pin and the page together, with that evidence.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const HOME = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const VISIBLE = text(HOME);

// Stale assertions rewritten (Ryan Scoggins, 2026-12-05: "Remove the extra stuff with Orion and filevine.
// Just list those emblems"): the tiles and chips now name each system with no status note, and the
// 'How a new case comes in' section (with its matter-opening step and Guide cards) is gone. The intent
// is kept as site-wide refusals: no sentence may claim GuideHerd writes to Filevine or Orion, and no
// sentence may promise a client record created in a practice-management system.
test('Filevine and Orion are listed, and never as writing clients or matters (#904 decision 1)', () => {
  assert.match(VISIBLE, /Filevine/, 'the Filevine emblem is listed');
  assert.match(VISIBLE, /Orion/, 'the Orion emblem is listed');
  for (const vendor of ['Filevine', 'Orion']) {
    assert.doesNotMatch(VISIBLE, new RegExp(vendor + '[^.]{0,80}\\b(creates?|opens?|writes?)\\b', 'i'),
      'no sentence may say GuideHerd creates, opens or writes anything in ' + vendor);
  }
});

test('the homepage promises no client record created in a practice-management system', () => {
  assert.doesNotMatch(VISIBLE, /(creates?|opens?|sets? up) (the |a |your )?client('s)? (record|in)/i,
    'no system has a validated path that creates the client record');
  assert.doesNotMatch(VISIBLE, /(Clio|Filevine|Orion)[^.]{0,60}\bclient record/i);
});

test('held capabilities are labelled; Lex (#905) and drafting (#906) are not', () => {
  const lex = HOME.slice(HOME.indexOf('id="lex"'), HOME.indexOf('id="demo"'));
  // #905: Lex is live in production for every customer firm, so its section carries no availability caveat.
  assert.doesNotMatch(text(lex), /coming soon|not yet available/i, 'Lex is available (#905): no coming-soon label');
  // Stale assertion rewritten (#906, DJ 2026-11-08: "update the homepage to remove drafting coming soon"): drafting
  // from a firm's own Word templates is live in production (Martinson & Beason). Intent kept: a capability's label
  // matches whether customers have it — drafting and its Word templates carry no coming-soon label, Filevine still does.
  const draft = HOME.slice(HOME.indexOf('id="panel-draft"'), HOME.indexOf('</div>', HOME.indexOf('GuideHerd never sends, signs or files a draft.')));
  assert.doesNotMatch(text(draft), /coming soon|not yet available/i, 'drafting is available (#906): no coming-soon label in its panel');
  assert.match(HOME, /draft: 'Drafting: a first draft from your own template, marked for attorney review\. Sample data\.'/, 'the drafting caption states the capability without a caveat');
  assert.doesNotMatch(HOME, /Drafting, coming soon/);
  assert.doesNotMatch(VISIBLE, /Word templates\W*coming soon/i, 'the Word templates tile and chip follow drafting');
  assert.match(VISIBLE, /Word templates/);
});

test('the homepage makes no voice claim and promises no call transfer', () => {
  // The #372 rule (claims.test.js) refuses voice claims site-wide, and the voice adapter cannot
  // transfer a live call (liveTransfer: false). The Guide cards that carried this pin are gone.
  assert.doesNotMatch(VISIBLE, /voice/i, 'the homepage makes no voice claim');
  assert.doesNotMatch(VISIBLE, /put (the caller|them|you) through|transfer/i);
});

test('the integrations field carries exactly 11 systems, as tiles and as phone chips', () => {
  assert.equal((HOME.match(/class="gh-tile"/g) || []).length, 11, '11 logo tiles, no empty ones');
  assert.equal((HOME.match(/class="gh-chip"/g) || []).length, 11, '11 chips on a phone');
  assert.doesNotMatch(VISIBLE, /Microsoft sign-in|sign in with Microsoft/i, 'no Microsoft sign-in tile');
  for (const card of ['No migration', 'No firewall changes', 'Nothing overwritten']) {
    assert.ok(VISIBLE.includes(card), 'the ' + card + ' card follows the tiles');
  }
});

test('the product window is an ARIA tablist with one panel per tab', () => {
  const tabs = [...HOME.matchAll(/role="tab"[^>]*id="(tab-[a-z]+)"[^>]*aria-controls="(panel-[a-z]+)"/g)];
  assert.deepEqual(tabs.map((m) => m[1]), ['tab-intake', 'tab-review', 'tab-draft']);
  for (const [, tab, panel] of tabs) {
    assert.match(HOME, new RegExp('role="tabpanel" id="' + panel + '" aria-labelledby="' + tab + '"'));
  }
  for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.ok(HOME.includes("'" + key + "'"), 'tabs handle ' + key);
  const review = HOME.slice(HOME.indexOf('id="panel-review"'), HOME.indexOf('id="panel-draft"'));
  assert.match(review, /Filed to your office server/, 'the filing notice lives inside the Intake review panel only');
  assert.equal(HOME.split('Filed to your office server').length - 1, 1);
});

test('one typeface, self-hosted: Inter Tight, no serif, italic or monospace, no third-party hosts', () => {
  const css = HOME.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(HOME, /Fraunces|Instrument Serif|JetBrains|Georgia|(?<!sans-)serif\b|monospace|font-style:\s*italic|<em>|<i>/,
    'the homepage uses Inter Tight only, with no italics');
  assert.match(css, /'Inter Tight'/);
  const fonts = fs.readFileSync(path.join(ROOT, 'assets', 'fonts.css'), 'utf8');
  for (const w of ['700', '800']) {
    for (const sub of ['latin', 'latin-ext']) {
      const file = 'inter-tight-normal-' + w + '-' + sub + '.woff2';
      assert.ok(fonts.includes('fonts/' + file), 'fonts.css declares ' + file);
      assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'fonts', file)), file + ' ships');
    }
  }
  for (const m of HOME.matchAll(/(?:src|href)="(https?:[^"]+)"/g)) {
    assert.match(m[1], /^https:\/\/(guideherd\.ai|app\.guideherd\.ai|www\.instagram\.com|x\.com|www\.facebook\.com|www\.threads\.com)(\/|$)/,
      'no third-party asset or script host: ' + m[1]);
  }
  for (const m of HOME.matchAll(/<(?:img|script)[^>]+src="([^"]+)"/g)) {
    assert.ok(!/^https?:/.test(m[1]), 'images and scripts load from the site itself: ' + m[1]);
    if (m[1].startsWith('/')) assert.ok(fs.existsSync(path.join(ROOT, m[1])), m[1] + ' exists');
  }
});

test('the Lex screenshot and the single-colour marks switch with the theme', () => {
  for (const pair of [['lex/lex-panel-dark.png', 'lex/lex-panel-light.png'],
    ['integrations/clio-dark.png', 'integrations/clio-light.png'],
    ['integrations/filevine-dark.png', 'integrations/filevine-light.png']]) {
    assert.match(HOME, new RegExp('class="only-dark" src="/images/' + pair[0]));
    assert.match(HOME, new RegExp('class="only-light" src="/images/' + pair[1]));
  }
});

// GitLab #1069 (DJ, 2026-12-12: "I do want synthetic out of it though"): no page a visitor can open on
// guideherd.ai says "synthetic", in its text, its alt or title attributes, or the script it loads. The raw
// source is checked, so attributes and scripts count; every top-level page is found, so a new page is
// covered without editing this list. Written by an AI agent (Claude Code).
test('no served page says "synthetic" (#1069)', () => {
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).concat(['status/index.html', 'support.js']);
  assert.ok(pages.includes('index.html') && pages.length >= 8, 'the served pages were found');
  for (const page of pages) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, page), 'utf8'), /synthetic/i, page + ' must not say "synthetic"');
  }
});
