"""Icono de Cierrabares (Liquid Glass): whisky con hielo sobre el fondo de la app, en claro y oscuro. SVG 1024x1024 a sangre."""
import math, sys, pathlib

def icon(dark: bool, layer: str = 'full') -> str:
    p = 'd' if dark else 'l'
    base = '#080A14' if dark else '#F1F3FA'
    blue, violet = ('#2F6FD0', '#7C4AE0')
    a1, a2, a3 = (0.85, 0.6, 0.4) if dark else (0.38, 0.30, 0.2)
    ring0, ring1 = ('#5AA2FF', '#B08CFF') if dark else ('#2F7BEA', '#8B5CF6')
    plus = '#EAF3FF' if dark else '#3F78D8'
    rim = '#FFFFFF' if dark else '#8EA6D2'
    gfill = 0.10 if dark else 0.38
    cx, cy, R = 512, 520, 384
    def pt(a, r):
        a = math.radians(a); return cx + r*math.cos(a), cy + r*math.sin(a)
    ticks = []
    for i in range(61):
        a = 135 + i*4.5
        big = i % 5 == 0
        x1, y1 = pt(a, 338 if big else 346); x2, y2 = pt(a, 366)
        ticks.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="url(#{p}tick)" stroke-width="{6 if big else 3.5}" stroke-linecap="round" opacity="{0.8 if big else 0.4}"/>')
    sx, sy = pt(135, R); ex, ey = pt(45, R)
    arc = f'M{sx:.1f},{sy:.1f} A{R},{R} 0 1 1 {ex:.1f},{ey:.1f}'
    bgmarkup = '' if layer == 'fg' else f'<rect width="1024" height="1024" fill="{base}"/><rect width="1024" height="1024" fill="url(#{p}b1)"/><rect width="1024" height="1024" fill="url(#{p}b2)"/><rect width="1024" height="1024" fill="url(#{p}b3)"/>'
    G = 'M290,290 L734,290 L688,770 Q682,806 646,806 L378,806 Q342,806 336,770 Z'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<defs>
<radialGradient id="{p}b1" cx="22%" cy="8%" r="75%"><stop offset="0" stop-color="{blue}" stop-opacity="{a1}"/><stop offset="1" stop-color="{blue}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}b2" cx="92%" cy="52%" r="62%"><stop offset="0" stop-color="{violet}" stop-opacity="{a2}"/><stop offset="1" stop-color="{violet}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}b3" cx="8%" cy="98%" r="70%"><stop offset="0" stop-color="{blue}" stop-opacity="{a3}"/><stop offset="1" stop-color="{blue}" stop-opacity="0"/></radialGradient>
<linearGradient id="{p}ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{ring0}"/><stop offset="1" stop-color="{ring1}"/></linearGradient>
<linearGradient id="{p}tick" gradientUnits="userSpaceOnUse" x1="128" y1="0" x2="896" y2="0"><stop offset="0" stop-color="{ring0}"/><stop offset="1" stop-color="{ring1}"/></linearGradient>
<linearGradient id="{p}liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC66A"/><stop offset=".5" stop-color="#E88A2B"/><stop offset="1" stop-color="#B4501A"/></linearGradient>
<linearGradient id="{p}glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".16" stop-color="#fff" stop-opacity=".06"/><stop offset=".82" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>
<linearGradient id="{p}ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".92"/><stop offset=".55" stop-color="#E3F3FF" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity=".7"/></linearGradient>
<linearGradient id="{p}badge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#5AA2FF" stop-opacity=".28"/></linearGradient>
<clipPath id="{p}inner"><path d="M312,312 L712,312 L672,748 Q668,764 650,764 L374,764 Q356,764 352,748 Z"/></clipPath>
<filter id="{p}blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="{p}soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="{p}shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#04060f" flood-opacity="{0.6 if dark else 0.26}"/></filter>
</defs>
{bgmarkup}
<path d="{arc}" fill="none" stroke="url(#{p}ring)" stroke-width="30" stroke-linecap="round" opacity="{0.55 if dark else 0.3}" filter="url(#{p}blur)"/>
<path d="{arc}" fill="none" stroke="url(#{p}ring)" stroke-width="14" stroke-linecap="round" opacity=".95"/>
{''.join(ticks)}
<g filter="url(#{p}shadow)"><path d="{G}" fill="#fff" fill-opacity="{gfill}"/></g>
<g clip-path="url(#{p}inner)">
<rect x="300" y="430" width="430" height="340" fill="#E48A2D"/>
<ellipse cx="512" cy="430" rx="196" ry="21" fill="#E48A2D" stroke="#fff" stroke-opacity=".38" stroke-width="3"/>
<rect x="318" y="430" width="64" height="340" fill="#fff" opacity=".14"/>
<ellipse cx="512" cy="770" rx="170" ry="26" fill="#FFB347" opacity=".45" filter="url(#{p}blur)"/>
</g>
<g>
<g transform="rotate(-16 430 452)"><rect x="356" y="380" width="150" height="144" rx="34" fill="url(#{p}ice)" stroke="#fff" stroke-opacity=".85" stroke-width="3"/><rect x="376" y="400" width="84" height="76" rx="22" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><rect x="372" y="394" width="58" height="30" rx="15" fill="#fff" opacity=".8"/></g>
<g transform="rotate(14 588 420)"><rect x="516" y="350" width="146" height="140" rx="34" fill="url(#{p}ice)" stroke="#fff" stroke-opacity=".85" stroke-width="3"/><rect x="536" y="370" width="82" height="74" rx="22" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><rect x="532" y="364" width="56" height="30" rx="15" fill="#fff" opacity=".8"/></g>

</g>
<g clip-path="url(#{p}inner)"><rect x="300" y="430" width="430" height="340" fill="#E48A2D" opacity=".34"/></g>
<path d="{G}" fill="url(#{p}glass)" stroke="{rim}" stroke-opacity=".85" stroke-width="6" stroke-linejoin="round"/>
<path d="M336,770 Q342,806 378,806 L646,806 Q682,806 688,770 L672,748 Q668,764 650,764 L374,764 Q356,764 352,748 Z" fill="#fff" fill-opacity=".28"/>
<ellipse cx="512" cy="290" rx="222" ry="20" fill="#fff" fill-opacity=".2" stroke="{rim}" stroke-opacity=".9" stroke-width="5"/>
<path d="M326,326 L352,326 L380,722" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="11" stroke-linecap="round" filter="url(#{p}soft)"/>
<path d="M698,330 L676,640" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>
<g filter="url(#{p}shadow)"><circle cx="736" cy="774" r="80" fill="url(#{p}badge)" stroke="#fff" stroke-opacity=".6" stroke-width="4"/></g>
<circle cx="736" cy="774" r="64" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
<path d="M736,744 V804 M706,774 H766" stroke="{plus}" stroke-opacity=".72" stroke-width="10" stroke-linecap="round"/>
</svg>'''

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1])
    for d in (False, True):
        (out / f'icon-{"dark" if d else "light"}.svg').write_text(icon(d))
