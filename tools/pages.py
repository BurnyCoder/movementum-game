"""Lays the pages of a PDF side by side in one picture, to look the layout over. Usage: python tools/pages.py <pdf> <picture> [first] [last] [columns] [dpi]. Needs pdftoppm (part of MiKTeX and of Poppler)."""
import glob
import subprocess
import sys
import tempfile

from PIL import Image

pdf, out, first, last, columns, dpi = sys.argv[1], sys.argv[2], *(sys.argv[3:] + ["1", "999", "4", "70"][len(sys.argv) - 3:])
with tempfile.TemporaryDirectory() as folder:
    subprocess.run(["pdftoppm", "-r", dpi, "-f", first, "-l", last, "-png", pdf, f"{folder}/p"], check=True)
    pages = [Image.open(f).convert("RGB") for f in sorted(glob.glob(f"{folder}/p-*.png"))]
    c, (w, h) = int(columns), pages[0].size
    sheet = Image.new("RGB", (w * min(c, len(pages)), h * -(-len(pages) // c)), "white")
    for i, page in enumerate(pages):
        sheet.paste(page, (i % c * w, i // c * h))
    sheet.save(out)
    print(len(pages), "pages", sheet.size)
