"""Bundle a Vite build into an offline page and a ZIP for static hosts."""

from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED


def bundle(root: Path) -> None:
    dist = root / "frontend/dist"
    html = (dist / "index.html").read_text(encoding="utf-8")
    html = html.replace('<html lang="en"', '<html data-static lang="en"')
    js, = (dist / "assets").glob("*.js")
    css, = (dist / "assets").glob("*.css")
    html = re.sub(r'<script type="module"[^>]*></script>', '', html)
    html = re.sub(r'<link rel="stylesheet"[^>]*>',
                  lambda _: '<style>' + css.read_text(encoding="utf-8") + '</style>', html)
    script = js.read_text(encoding="utf-8").replace("</script", r"<\/script")
    html = html.replace("</body>", '<script type="module">' + script + '</script></body>')
    if 'data-static' not in html or '/assets/' in html:
        raise ValueError('Check the Vite output for files that still need to be inlined.')
    page = root / "SwipeWise.html"
    page.write_text(html, encoding="utf-8")
    with ZipFile(root / 'SwipeWise-Publish.zip', 'w', ZIP_DEFLATED) as site:
        site.write(page, 'index.html')
    print("Created SwipeWise.html and SwipeWise-Publish.zip")


if __name__ == "__main__":
    bundle(Path(__file__).resolve().parent)
