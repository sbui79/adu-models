# ADU and Interior Designs

Static site for the Adu Interior Designs Pinterest account: twelve backyard ADU concepts (420 to 650 sq ft) with floor plans, room pictures and furnishing lists.
All pictures are concept images, not photos of real homes; plans are concept plans for design inspiration, not for construction.
Amazon links are affiliate links; as an Amazon Associate I earn from qualifying purchases.

Site: https://sbui79.github.io/adu-models/

## Rebuild

| You changed | Run, from this folder |
| --- | --- |
| Home page or `looks/` text or rooms (`site-build/build_studio.py`) | `python3 site-build/build_studio.py` (needs `lxml` and ImageMagick) |
| Models, items or markers (`customize.html`) | `node site-build/build_models.mjs .` |
| Calculator | `node site-build/build_calculator.mjs` |
| Header, menu, search, Saved or footer (`site-build/shell.py`), or any page by hand | `python3 site-build/clean_patch.py` |

The header and footer are defined once, in `site-build/shell.py`, and styled in `studio/shell.css`. The home page and `looks/` use `studio/style.css`; every other page uses `clean.css`. Every build ends with the same header and footer, so the order you run them in does not matter. Before publishing: `node --test site-build/tests/*.mjs`.
