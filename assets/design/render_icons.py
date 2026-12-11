"""Genera los iconos de la app (PNG) a partir de make_icons.py.
Uso, desde esta carpeta:  python3 render_icons.py
Necesita: pip install playwright pillow  y  playwright install chromium"""
import io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
from make_icons import icon

here = pathlib.Path(__file__).parent
assets = here.parent
public = assets.parent / 'public'

def bg_only(svg: str) -> str:
    return svg[: svg.index('<path d="M')] + '</svg>'

def render(page, svg: str, size: int = 1024, scale: float = 1.0, transparent: bool = False) -> Image.Image:
    page.set_viewport_size({'width': size, 'height': size})
    page.set_content(
        f'<style>html,body{{margin:0;background:transparent}}.w{{width:{size}px;height:{size}px;display:grid;place-items:center}}'
        f'svg{{width:{size}px;height:{size}px;transform:scale({scale})}}</style><div class="w">{svg}</div>'
    )
    png = page.screenshot(omit_background=transparent, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
    return Image.open(io.BytesIO(png)).convert('RGBA')

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    light = render(pg, icon(False))
    dark = render(pg, icon(True))
    fg = render(pg, icon(True, 'fg'), scale=0.64, transparent=True)
    bg = render(pg, bg_only(icon(True)))
    b.close()

def flat(im):  # iOS no admite transparencia en el icono
    out = Image.new('RGB', im.size, (255, 255, 255))
    out.paste(im, mask=im.split()[3])
    return out

flat(light).save(assets / 'icon-light.png')
flat(dark).save(assets / 'icon-dark.png')
flat(light).save(assets / 'icon.png')
fg.save(assets / 'android-icon-foreground.png')
flat(bg).save(assets / 'android-icon-background.png')
# monocromo (iconos temáticos de Android): silueta blanca con la opacidad del dibujo
a = fg.split()[3].point(lambda v: min(255, int(v * 1.6)))
mono = Image.new('RGBA', fg.size, (255, 255, 255, 0)); mono.putalpha(a)
mono.save(assets / 'android-icon-monochrome.png')
flat(light).resize((196, 196), Image.LANCZOS).save(assets / 'favicon.png')
flat(dark).resize((180, 180), Image.LANCZOS).save(public / 'apple-touch-icon.png')
flat(dark).resize((192, 192), Image.LANCZOS).save(public / 'icon-192.png')
flat(dark).resize((512, 512), Image.LANCZOS).save(public / 'icon-512.png')
print('iconos listos')
