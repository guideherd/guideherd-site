#!/usr/bin/env python3
"""Render the email-signature social icons (assets/email/*.png).

Gmail and most mail clients will not show SVG in a signature and only show
images they can load from a public URL, so the footer's inline SVG icons
(Bootstrap Icons 1.13.1, MIT) are rendered here as small PNGs: the glyph in
white on a GuideHerd teal disc. They are drawn at 2x (48px) so they stay
sharp when a signature shows them at 24px.

The glyphs are read from the footer of index.html, so the signature icons
can never drift from the icons the site itself shows.

Usage: python3 scripts/render_signature_icons.py   (needs cairosvg)
"""
import os
import re
import sys

import cairosvg

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'email')
SIZE = 48           # pixels, 2x of the 24px a signature shows
TEAL = '#2FA4A0'    # the footer's hover/brand teal
GLYPH = 0.52        # glyph width as a share of the disc

NETWORKS = {
    'instagram': 'Instagram',
    'x': 'X',
    'facebook': 'Facebook',
    'threads': 'Threads',
}


def footer_paths():
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()
    nav = re.search(r'<nav class="footer-social".*?</nav>', html, re.S)
    if not nav:
        sys.exit('index.html has no footer-social nav')
    found = {}
    for label, body in re.findall(
            r'aria-label="GuideHerd on ([^"]+)".*?<svg[^>]*>(.*?)</svg>', nav.group(0), re.S):
        found[label] = body.strip()
    return found


def main():
    paths = footer_paths()
    os.makedirs(OUT, exist_ok=True)
    scale = SIZE * GLYPH / 16
    offset = (SIZE - 16 * scale) / 2
    for slug, label in NETWORKS.items():
        if label not in paths:
            sys.exit(f'footer has no {label} icon')
        body = paths[label].replace('<path ', '<path fill="#FFFFFF" ')
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" '
            f'viewBox="0 0 {SIZE} {SIZE}">'
            f'<circle cx="{SIZE/2}" cy="{SIZE/2}" r="{SIZE/2}" fill="{TEAL}"/>'
            f'<g transform="translate({offset:.3f} {offset:.3f}) scale({scale:.4f})">{body}</g>'
            '</svg>')
        dest = os.path.join(OUT, slug + '.png')
        cairosvg.svg2png(bytestring=svg.encode(), write_to=dest,
                         output_width=SIZE, output_height=SIZE)
        print('wrote', os.path.relpath(dest, ROOT))


if __name__ == '__main__':
    main()
