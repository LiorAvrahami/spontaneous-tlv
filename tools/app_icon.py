#!/usr/bin/env python3
"""Draw the app icons as street signs, with the lettering of the page's own fonts.

Usage: python3 tools/app_icon.py        needs: pip install fonttools brotli cairosvg
  assets/img/icon.svg, icon-192.png, icon-512.png   the whole sign, for computers and app lists
  assets/img/maskable-192.png, maskable-512.png     the sign on the page's grey, for phones that crop icons to a circle
  assets/img/apple-touch-icon.png                   the sign without round corners; the iPhone rounds them itself
  assets/img/favicon.svg                            one letter, readable in a browser tab
"""
import pathlib, cairosvg
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
FONT = {k: TTFont(f'assets/fonts/karantina-{v}-700-normal.woff2') for k, v in (('he', 'hebrew'), ('la', 'latin'))}
BLUE, GREY, OUT = '#154FA3', '#D9DCDB', pathlib.Path('assets/img')

def words(text, which, x, y, w=None, h=None, right=False, room=None):
    """White lettering with its top left corner at x, y, scaled to a width or a height. Returns the path and its height."""
    f = FONT[which]; glyphs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f['hmtx']; at, row = 0, []
    for c in reversed(text) if which == 'he' else text:                      # Hebrew runs right to left
        g = cmap.get(ord(c)); row += [(g, at)] if c != ' ' else []; at += hmtx[g][0] if g else 200
    box = []
    for g, dx in row: p = BoundsPen(glyphs); glyphs[g].draw(p); box.append((p.bounds[0] + dx, p.bounds[1], p.bounds[2] + dx, p.bounds[3]))
    x0, y0, x1, y1 = min(b[0] for b in box), min(b[1] for b in box), max(b[2] for b in box), max(b[3] for b in box); s = w / (x1 - x0) if w else h / (y1 - y0)
    if right: x += room - (x1 - x0) * s
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    for g, dx in row: glyphs[g].draw(TransformPen(pen, (s, 0, 0, -s, x + (dx - x0) * s, y + y1 * s)))
    return f'<path fill="#fff" d="{pen.getCommands()}"/>', (y1 - y0) * s

def lines(x, w, first, gap, latin):
    """The street name on two lines (and in English), centred from top to bottom."""
    def at(y):
        a, h1 = words('רחוב', 'he', x, y, h=first, right=True, room=w); b, h2 = words('ספונטני', 'he', x, y + h1 + gap, w=w); out, end = a + b, y + h1 + gap + h2
        if latin: c, h3 = words('Spontaneous St.', 'la', x, end + 1.55 * gap, w=w); out, end = out + c, end + 1.55 * gap + h3
        return out, end
    high = at(0)[1]; top = (512 - high) / 2; return at(top)[0], top, high

def frame(corner, inset, line, inside, round_=True):
    i = inset + line / 2
    return f'<rect width="512" height="512"{f" rx=\"{corner}\"" if round_ else ""} fill="{BLUE}"/><rect x="{i}" y="{i}" width="{512 - 2 * i}" height="{512 - 2 * i}" rx="{corner - i}" fill="none" stroke="#fff" stroke-width="{line}"/>{inside}'
svg = lambda body: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{body}</svg>'
png = lambda name, s, size: cairosvg.svg2png(bytestring=s.encode(), output_width=size, output_height=size, write_to=str(OUT / name))

sign = lines(76, 360, 104, 26, True)[0]; full = svg(frame(92, 20, 13, sign))
(OUT / 'icon.svg').write_text(full); png('icon-192.png', full, 192); png('icon-512.png', full, 512); png('apple-touch-icon.png', svg(frame(92, 26, 13, lines(84, 344, 99, 25, True)[0], False)), 180)
(OUT / 'favicon.svg').write_text(svg(frame(96, 24, 26, words('S', 'la', 256 - 72, 104, h=304)[0])))
text, top, high = lines(122, 268, 66, 18, False)
small = svg(f'<rect width="512" height="512" fill="{GREY}"/><rect x="86" y="{top - 34:.0f}" width="340" height="{high + 84:.0f}" rx="26" opacity=".22"/><rect x="86" y="{top - 42:.0f}" width="340" height="{high + 84:.0f}" rx="26" fill="{BLUE}"/><rect x="98" y="{top - 30:.0f}" width="316" height="{high + 60:.0f}" rx="16" fill="none" stroke="#fff" stroke-width="9"/>{text}')
for z in (192, 512): png(f'maskable-{z}.png', small, z)
print('icons written to', OUT)
