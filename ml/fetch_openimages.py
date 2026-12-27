"""Download the everyday photos listed in openimages.csv.

Most come from Open Images V7; more battery photos come from Wikimedia Commons
and Flickr. They are cropped to the object's box where there is one, and are
saved small. The csv keeps each photo's author, licence and page.
"""

import csv
import io
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).parent
MANIFEST = ROOT / "openimages.csv"
OUT = ROOT / "data" / "openimages"
SHORT_SIDE = 288
MARGIN = 0.2
WIKIMEDIA = ".wikimedia.org/"
HEADERS = {"User-Agent": "waste-photo-fetch/1.0"}


def crop_box(size, box, margin=MARGIN):
    """Pixel crop around a box given as 0..1 fractions, with some background, kept inside the image."""
    w, h = size
    x0, x1, y0, y1 = box
    pad = margin * max((x1 - x0) * w, (y1 - y0) * h)
    return (max(0, round(x0 * w - pad)), max(0, round(y0 * h - pad)),
            min(w, round(x1 * w + pad)), min(h, round(y1 * h + pad)))


def fetch(row):
    """Save one photo. Returns an error string, or None if it worked or was already there."""
    path = OUT / row["label"] / f"{row['id']}.jpg"
    if path.exists():
        return None
    for attempt in range(3):
        try:
            request = urllib.request.Request(row["url"], headers=HEADERS)
            with urllib.request.urlopen(request, timeout=30) as r:
                image = Image.open(io.BytesIO(r.read()), formats=("JPEG",)).convert("RGB")
            if row["box"]:
                image = image.crop(crop_box(image.size, [float(v) for v in row["box"].split()]))
            scale = SHORT_SIDE / min(image.size)
            if scale < 1:
                image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
            path.parent.mkdir(parents=True, exist_ok=True)
            image.save(path, quality=90)
            return None
        except OSError as err:
            error = f"{row['id']}: {err}"
            wait = err.headers.get("Retry-After", "") if isinstance(err, urllib.error.HTTPError) else ""
            time.sleep(int(wait) if wait.isdigit() else attempt + 1)
    return error


def fetch_slowly(row):
    """Save one Wikimedia photo, then pause: it refuses fast downloads."""
    new = not (OUT / row["label"] / f"{row['id']}.jpg").exists()
    error = fetch(row)
    if new:
        time.sleep(2)
    return error


def main():
    """Download every photo in the csv: Wikimedia one at a time, the rest 32 at a time."""
    with open(MANIFEST) as f:
        rows = list(csv.DictReader(f))
    slow = [r for r in rows if WIKIMEDIA in r["url"]]
    fast = [r for r in rows if WIKIMEDIA not in r["url"]]
    with ThreadPoolExecutor(32) as pool:
        errors = [e for e in pool.map(fetch, fast) if e]
    errors += [e for e in map(fetch_slowly, slow) if e]
    print(f"{len(rows) - len(errors)} of {len(rows)} photos in {OUT}")
    print("\n".join(errors[:20]))


if __name__ == "__main__":
    main()
