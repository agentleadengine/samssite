"""Static contracts for the shared Advisor design."""
import colorsys
import re
import subprocess
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {"demos", "for", "friends", "playbook", "queva", "agent", "assistant"}
STYLES = ("brand.css", "styles.css", "consulting-home.css", "offer-pages.css", "library.css", "playbooks.css", "papers.css")
OLD_FONTS = re.compile(r"fonts\.googleapis\.com|fonts\.gstatic\.com|\b(?:Kalam|Caveat|Instrument Serif|Fraunces|Archivo)\b", re.I)
COLOR = re.compile(r"(?<![\w&/])#([0-9a-f]{6}|[0-9a-f]{3})\b", re.I)


def purple_hex(source):
    for match in COLOR.finditer(source):
        value = match[1]
        if len(value) == 3:
            value = "".join(channel * 2 for channel in value)
        rgb = tuple(int(value[index:index + 2], 16) / 255 for index in (0, 2, 4))
        hue, saturation, brightness = colorsys.rgb_to_hsv(*rgb)
        if .68 <= hue <= .88 and saturation >= .06 and brightness >= .18:
            yield match[0]


def branded_pages():
    names = subprocess.check_output(["git", "ls-files", "-z", "*.html"], cwd=ROOT, text=True)
    for name in filter(None, names.split("\0")):
        path = Path(name)
        if path.parts[0] in EXCLUDED or path.parts[0].startswith("real-estate"):
            continue
        source = (ROOT / path).read_text()
        if (re.search(r'<link\b[^>]+(?:[/"])(?:styles|consulting-home|brand)\.css\b', source)
                or path.parts[0] == "papers"
                or path.name in {"sample-audit.html", "maintenance.html"}):
            yield path, source


def test_advisor_markup():
    failures = []
    count = 0
    for path, source in branded_pages():
        count += 1
        soup = BeautifulSoup(source, "html.parser")
        links = [tag.get("href") for tag in soup.select('link[rel="stylesheet"]')]
        if not links or links[0] != "/brand.css?v=20261211":
            failures.append((path, "brand stylesheet order"))
        if [tag.get("href") for tag in soup.select('link[rel="preload"][as="font"]')] != [
            "/fonts/newsreader.woff2", "/fonts/inter.woff2"
        ]:
            failures.append((path, "font preloads"))
        wordmark = soup.select_one(".topbar .logo")
        if not wordmark or wordmark.get_text(strip=True) != "Sam Ochoa" or wordmark.find("img"):
            failures.append((path, "wordmark"))
        if OLD_FONTS.search(" ".join(
            [tag.get("href", "") for tag in soup.find_all("link")]
            + [tag.get_text() for tag in soup.find_all("style")]
            + [tag.get("style", "") for tag in soup.select("[style]")]
        )):
            failures.append((path, "legacy fonts"))
        if found := sorted(set(purple_hex(source))):
            failures.append((path, found))
        if not soup.select_one('link[rel="icon"][href="/favicon.svg"]') or not soup.select_one(
            'link[rel="apple-touch-icon"][href="/apple-touch-icon.png"]'
        ):
            failures.append((path, "site icons"))
    assert count > 1100
    assert not failures, failures


def test_advisor_styles():
    for name in STYLES:
        source = (ROOT / name).read_text()
        assert not OLD_FONTS.search(source), name
        assert not list(purple_hex(source)), name
        assert not re.search(r"text-transform\s*:\s*uppercase", source, re.I), name
