"""Render the ASD Buddy icon set (wooden A-S-D blocks + apple) with headless Chrome."""
import asyncio, base64, math, os, sys
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
FONT = base64.b64encode(open(os.path.join(HERE, 'font/package/files/fredoka-latin-700-normal.woff2'), 'rb').read()).decode()

PANELS = [  # (letter or None, panel color, darker panel edge)
    ('A', '#E5533D', '#B83A27'),
    ('S', '#3B7DD8', '#2A5DA8'),
    ('D', '#45A55A', '#2F7D41'),
    (None, '#F4BC3A', '#C9922A'),
]
ROT = [-2.5, 2, 1.5, -2]


def apple(cx, cy, r, mono=False):
    """Simple storybook apple centred at cx, cy with radius r."""
    body = '#D93A2B' if not mono else 'black'
    shine = '' if mono else f'<ellipse cx="{cx - r*0.38}" cy="{cy - r*0.18}" rx="{r*0.16}" ry="{r*0.28}" fill="#fff" opacity="0.45" transform="rotate(-20 {cx - r*0.38} {cy - r*0.18})"/>'
    leaf = '#3E9B4F' if not mono else 'black'
    stem = '#6B4426' if not mono else 'black'
    path = (
        f'M {cx} {cy - r*0.62} '
        f'C {cx - r*0.25} {cy - r*0.95}, {cx - r*1.15} {cy - r*0.85}, {cx - r*1.02} {cy + r*0.05} '
        f'C {cx - r*0.92} {cy + r*0.8}, {cx - r*0.45} {cy + r*1.08}, {cx - r*0.18} {cy + r*0.98} '
        f'C {cx - r*0.06} {cy + r*0.94}, {cx + r*0.06} {cy + r*0.94}, {cx + r*0.18} {cy + r*0.98} '
        f'C {cx + r*0.45} {cy + r*1.08}, {cx + r*0.92} {cy + r*0.8}, {cx + r*1.02} {cy + r*0.05} '
        f'C {cx + r*1.15} {cy - r*0.85}, {cx + r*0.25} {cy - r*0.95}, {cx} {cy - r*0.62} Z'
    )
    return (
        f'<path d="M {cx} {cy - r*0.6} Q {cx + r*0.05} {cy - r*0.95} {cx + r*0.18} {cy - r*1.12}" stroke="{stem}" stroke-width="{r*0.13}" stroke-linecap="round" fill="none"/>'
        f'<path d="M {cx + r*0.1} {cy - r*0.86} C {cx + r*0.35} {cy - r*1.22}, {cx + r*0.85} {cy - r*1.18}, {cx + r*0.92} {cy - r*1.0} '
        f'C {cx + r*0.7} {cy - r*0.72}, {cx + r*0.3} {cy - r*0.7}, {cx + r*0.1} {cy - r*0.86} Z" fill="{leaf}"/>'
        f'<path d="{path}" fill="{body}"/>' + shine
    )


def block(x, y, s, letter, panel, panel_edge, rot, idx, mono=False):
    d = s * 0.15  # depth of the visible top/right faces
    cx, cy = x + s / 2, y + s / 2
    rr = s * 0.07
    g = f'<g transform="rotate({rot} {cx} {cy})">'
    if mono:
        # silhouette: whole cube in black; letter/apple punched out via mask
        g += f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{rr*1.6}" fill="black"/>'
        inner = (
            f'<text x="{cx}" y="{cy + s*0.25}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="{s*0.7}" fill="white">{letter}</text>'
            if letter else apple(cx, cy + s * 0.05, s * 0.27, mono=True).replace('black', 'white')
        )
        return g + f'<g>{inner}</g></g>'
    wood_top, wood_side, wood_front, wood_edge = '#F5D6A6', '#C98F55', '#E8BC84', '#9A6533'
    grain = ''.join(
        f'<path d="M {x} {y + s*(0.12 + 0.19*i)} C {x + s*0.3} {y + s*(0.08 + 0.19*i)}, {x + s*0.6} {y + s*(0.18 + 0.19*i)}, {x + s} {y + s*(0.11 + 0.19*i)}" '
        f'stroke="{wood_edge}" stroke-width="{s*0.008}" fill="none" opacity="0.28"/>'
        for i in range(5)
    )
    pad = s * 0.12
    px, py, ps = x + pad, y + pad, s - 2 * pad
    g += (
        # top + right faces (the "3D" part of the toy block)
        f'<path d="M {x} {y} L {x+d} {y-d} L {x+s+d} {y-d} L {x+s} {y} Z" fill="{wood_top}" stroke="{wood_edge}" stroke-width="{s*0.012}" stroke-linejoin="round"/>'
        f'<path d="M {x+s} {y} L {x+s+d} {y-d} L {x+s+d} {y+s-d} L {x+s} {y+s} Z" fill="{wood_side}" stroke="{wood_edge}" stroke-width="{s*0.012}" stroke-linejoin="round"/>'
        # small coloured panel on the top face (like real ABC blocks)
        f'<path d="M {x+s*0.2+d*0.2} {y-d*0.2} L {x+s*0.2+d*0.8} {y-d*0.8} L {x+s*0.8+d*0.8} {y-d*0.8} L {x+s*0.8+d*0.2} {y-d*0.2} Z" fill="{PANELS[(idx+1)%4][1]}" opacity="0.85"/>'
        # front face
        f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{rr}" fill="{wood_front}" stroke="{wood_edge}" stroke-width="{s*0.012}"/>'
        f'<clipPath id="c{idx}"><rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{rr}"/></clipPath><g clip-path="url(#c{idx})">{grain}</g>'
        # painted panel, slightly recessed
        f'<rect x="{px}" y="{py + s*0.015}" width="{ps}" height="{ps}" rx="{rr*0.9}" fill="{panel_edge}"/>'
        f'<rect x="{px}" y="{py}" width="{ps}" height="{ps}" rx="{rr*0.9}" fill="{panel}"/>'
        f'<rect x="{px + ps*0.06}" y="{py + ps*0.05}" width="{ps*0.88}" height="{ps*0.18}" rx="{ps*0.09}" fill="#fff" opacity="0.14"/>'
    )
    if letter:
        g += (
            f'<text x="{cx + s*0.012}" y="{cy + s*0.245}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="{s*0.62}" fill="{panel_edge}">{letter}</text>'
            f'<text x="{cx}" y="{cy + s*0.23}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="{s*0.62}" fill="#FFF8EC">{letter}</text>'
        )
    else:
        g += apple(cx, cy + s * 0.06, s * 0.25)
    return g + '</g>'


def blocks(size, scale, mono=False, cy_offset=0.0):
    """Four blocks laid out 2x2 and centred in a size x size canvas. scale = fraction of canvas the group spans."""
    span = size * scale
    gap = span * 0.07
    s = (span - gap) / 2 / 1.08  # leave room for the depth faces
    d = s * 0.15
    total_w = 2 * s + gap + d
    total_h = 2 * s + gap + d
    ox = (size - total_w) / 2
    oy = (size - total_h) / 2 + d + size * cy_offset
    pos = [(ox, oy), (ox + s + gap, oy), (ox, oy + s + gap), (ox + s + gap, oy + s + gap)]
    shadow = '' if mono else f'<ellipse cx="{size/2 + d/2}" cy="{oy + 2*s + gap + s*0.1}" rx="{total_w*0.5}" ry="{s*0.09}" fill="#7A4E22" opacity="0.18"/>'
    return shadow + ''.join(block(px, py, s, *PANELS[i][:1], PANELS[i][1], PANELS[i][2], ROT[i], i, mono) for i, (px, py) in enumerate(pos))


def svg(size, mode):
    bg = ''
    if mode in ('icon', 'bg'):
        bg = (
            f'<defs><radialGradient id="bgG" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#FFF9EE"/><stop offset="1" stop-color="#F3E2C3"/></radialGradient></defs>'
            f'<rect width="{size}" height="{size}" fill="url(#bgG)"/>'
        )
    if mode == 'bg':
        body = ''
    elif mode == 'icon':
        body = blocks(size, 0.74)
    elif mode == 'fg':  # Android adaptive: keep inside the 66% safe circle
        body = blocks(size, 0.48)
    elif mode == 'mono':
        body = blocks(size, 0.48, mono=True)
    elif mode == 'splash':
        body = blocks(size, 0.9)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">{bg}{body}</svg>'


HTML = """<html><head><style>
@font-face {{ font-family: Fredoka; font-weight: 700; src: url(data:font/woff2;base64,{font}) format('woff2'); }}
html,body {{ margin:0; background: transparent; }}
</style></head><body>{svg}</body></html>"""


async def main():
    jobs = [
        ('icon.png', 1024, 'icon'),
        ('android-icon-foreground.png', 1024, 'fg'),
        ('android-icon-background.png', 1024, 'bg'),
        ('android-icon-monochrome.png', 1024, 'mono'),
        ('splash-icon.png', 1024, 'splash'),
        ('favicon.png', 1024, 'icon'),
    ]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for name, size, mode in jobs:
            pg = await b.new_page(viewport={'width': size, 'height': size})
            await pg.set_content(HTML.format(font=FONT, svg=svg(size, mode)))
            await pg.evaluate('document.fonts.ready')
            await pg.wait_for_timeout(200)
            await pg.screenshot(path=os.path.join(OUT, name), omit_background=True)
            await pg.close()
        await b.close()
    # mono: Android uses only the alpha channel -> make it white on transparent
    from PIL import Image
    m = Image.open(os.path.join(OUT, 'android-icon-monochrome.png')).convert('RGBA')
    px = m.load()
    for yy in range(m.height):
        for xx in range(m.width):
            r, g_, b_, a = px[xx, yy]
            lum = (r + g_ + b_) / 3
            # black block = opaque, white letters = transparent
            px[xx, yy] = (255, 255, 255, int(a * (1 - lum / 255)))
    m.save(os.path.join(OUT, 'android-icon-monochrome.png'))
    f = Image.open(os.path.join(OUT, 'favicon.png')).resize((48, 48), Image.LANCZOS)
    f.save(os.path.join(OUT, 'favicon.png'))
    # iOS icons must not have transparency
    i = Image.open(os.path.join(OUT, 'icon.png')).convert('RGB')
    i.save(os.path.join(OUT, 'icon.png'))


asyncio.run(main())
print('ok')
