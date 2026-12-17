"""Create separate source and portable pages. Run with Python 3.10+."""
from pathlib import Path

base = Path(__file__).resolve().parent
def read(name):
    return (base / name).read_text(encoding="utf-8")

live = read("index.html")
demo = live.replace('data-mode="live"', 'data-mode="demo"').replace('真实分析', '虚构演示')
demo = demo.replace('<script src="engine.js">', '<script src="data.js"></script><script src="engine.js">')
demo = demo.replace("connect-src 'self'", "connect-src 'none'")
(base / 'demo.html').write_text(demo, encoding='utf-8')

for name, page in [('GEO-Radar.html', live), ('GEO-Radar-Demo.html', demo)]:
    page = page.replace("script-src 'self'", "script-src 'unsafe-inline'").replace("connect-src 'self'", "connect-src 'none'")
    page = page.replace('<body ', '<body data-portable="true" ')
    page = page.replace('<link rel="stylesheet" href="style.css">', '<style>' + read('style.css') + '</style>')
    for file in ['data.js','engine.js','app.js']:
        tag = f'<script src="{file}"></script>'
        if tag in page:
            page = page.replace(tag, '<script>' + read(file).replace('</script>', r'<\/script>') + '</script>')
    (base / name).write_text(page, encoding='utf-8')
