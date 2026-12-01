"""Ekstrak markup frame dari file desain (.dc.html) menjadi HTML statis untuk dirender."""
import re, sys, pathlib
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).parent / 'frame-src'
BLOBS = {
 'd6facbcf60fe833eedc4c98f8ff6ea57':'../../public/assets/logo.png','cc8ea405739d56a50a03f2879fd3064c':'../../public/assets/innofest.png',
 '11870c564974e51e264fee857f524a6c':'../../public/assets/mascot/start.png','079ab479835f5548465c346b4965931b':'../../public/assets/mascot/cekrek.png',
 '052bfac9edcf76511cde07cf80122c97':'../../public/assets/mascot/cekhasil.png','a4bca11eb86dd1b1d939d871463760f8':'../../public/assets/mascot/selesai.png'}
FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Caveat:wght@600;700&'
         'family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">')
for key, name in {'A':'Frame','B':'FramePortrait','C':'FrameSquare','D':'FrameStrip'}.items():
    t = (SRC/f'{name}.dc.html').read_text()
    body = re.search(r'<x-dc>.*?</helmet>(.*?)</x-dc>', t, re.S).group(1)
    for b, p in BLOBS.items(): body = body.replace(f'/_blob/{b}', p)
    m = re.search(r'<sc-for list="\{\{ shots \}\}".*?>(.*?)</sc-for>', body, re.S)
    if m:
        body = body.replace(m.group(0), ''.join(m.group(1).replace('{{ s.top }}', str(tp)).replace('{{ s.n }}', str(n))
                                              for n, tp in [(1,150),(2,648),(3,1146)]))
    # tandai lubang foto
    body, n = re.subn(r'<div style="([^"]*?overflow: hidden; background: #34574A[^"]*)">', r'<div data-hole style="\1">', body)
    assert n >= 1, key
    OUT.joinpath(f'{key}.html').write_text(f'<!doctype html><meta charset="utf-8">{FONTS}<style>body{{margin:0;background:#fff}}</style>{body}')
    print(key, 'holes:', n)
