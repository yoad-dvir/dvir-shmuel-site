# חותך תמונת רשת 2x2 לארבע תמונות נפרדות ושומר אותן ב-src/static/photos בשני גדלים.
# מזהה לבד את המסגרות הלבנות שבין התמונות.
# שימוש: python3 tools/crop-photos.py <קובץ-רשת>
import os
import sys

import numpy as np
from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'static', 'photos')
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGB')
white = np.asarray(im).min(axis=2) > 238


def bands(share):
    """מחזיר את טווחי הפיקסלים שאינם מסגרת לבנה."""
    spans, start = [], None
    for i, v in enumerate(share):
        if v < 0.97 and start is None:
            start = i
        if v >= 0.97 and start is not None:
            spans.append((start, i))
            start = None
    if start is not None:
        spans.append((start, len(share)))
    return [s for s in spans if s[1] - s[0] > 200]


cols, rows = bands(white.mean(axis=0)), bands(white.mean(axis=1))
assert len(cols) == 2 and len(rows) == 2, (cols, rows)
names = [['site', 'plant'], ['briefing', 'meeting']]
m = 8  # שוליים פנימיים, כדי לא לכלול פינות מעוגלות או שארית מסגרת
for r, (y0, y1) in enumerate(rows):
    for c, (x0, x1) in enumerate(cols):
        panel = im.crop((x0 + m, y0 + m, x1 - m, y1 - m))
        side = min(panel.size)
        left = (panel.size[0] - side) // 2
        panel = panel.crop((left, 0, left + side, side))
        for width in (960, 560):
            path = os.path.join(out, f'{names[r][c]}-{width}.webp')
            panel.resize((width, width), Image.LANCZOS).save(path, 'WEBP', quality=82, method=6)
            print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB')
