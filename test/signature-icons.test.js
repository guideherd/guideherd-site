'use strict';
// Email-signature social icons (assets/email/*.png).
//
// Gmail will not show SVG in a signature and only shows images it can load
// from a public URL, so the footer's icons are also published as small PNGs
// that a signature can point at. scripts/render_signature_icons.py makes
// them from the footer's own SVGs. These pins keep them shipped, PNG, and
// one for every network the footer links.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = (...p) => path.join(__dirname, '..', ...p);

const ICONS = {
  instagram: 'Instagram',
  x: 'X',
  facebook: 'Facebook',
  threads: 'Threads',
};

test('every footer network has a 48x48 PNG signature icon', () => {
  for (const slug of Object.keys(ICONS)) {
    const file = root('assets', 'email', slug + '.png');
    assert.ok(fs.existsSync(file), 'missing assets/email/' + slug + '.png');
    const b = fs.readFileSync(file);
    assert.equal(b.subarray(0, 8).toString('binary'), '\x89PNG\r\n\x1a\n', slug + ' is not a PNG');
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [48, 48], slug);
    assert.ok(b.length < 20000, slug + ' should stay small enough for a signature');
  }
});

test('the footer still links every network the signature icons cover', () => {
  const html = fs.readFileSync(root('index.html'), 'utf8');
  for (const label of Object.values(ICONS)) {
    assert.match(html, new RegExp('aria-label="GuideHerd on ' + label + '"'), label);
  }
});

test('the build ships the signature icons (assets/ is copied wholesale)', () => {
  assert.match(fs.readFileSync(root('scripts', 'build-site.sh'), 'utf8'),
    /cp -R assets images status/);
});
