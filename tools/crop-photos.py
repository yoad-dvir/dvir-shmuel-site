# חותך תמונת רשת 2x2 לארבע תמונות נפרדות ושומר אותן ב-src/static/photos בשני גדלים.
# שימוש: python3 tools/crop-photos.py <קובץ-רשת>
import os
import sys
from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', 'src', 'static', 'photos')
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGB')
m = 8  # שוליים פנימיים, כדי לא לכלול את המסגרת הלבנה
boxes = {
    'site': (13 + m, 14 + m, 1011 - m, 1016 - m),
    'plant': (1037 + m, 14 + m, 2035 - m, 1016 - m),
    'briefing': (13 + m, 1040 + m, 1011 - m, 2035 - m),
    'meeting': (1037 + m, 1040 + m, 2035 - m, 2035 - m),
}
for name, box in boxes.items():
    panel = im.crop(box)
    side = min(panel.size)
    panel = panel.crop((0, 0, side, side))
    for width in (960, 560):
        path = os.path.join(out, f'{name}-{width}.webp')
        panel.resize((width, width), Image.LANCZOS).save(path, 'WEBP', quality=82, method=6)
        print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB')
