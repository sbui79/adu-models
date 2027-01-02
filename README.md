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
| Tag your room (`site-build/build_tag_room.mjs`; behavior and look in `pixel-layers/`) | `node site-build/build_tag_room.mjs` |
| Calculator | `node site-build/build_calculator.mjs` |
| Header, menu, search, Saved or footer (`site-build/shell.py`), or any page by hand | `python3 site-build/clean_patch.py` |

The header and footer are defined once, in `site-build/shell.py`, and styled in `studio/shell.css`. The home page and `looks/` use `studio/style.css`; every other page uses `clean.css`. Every build ends with the same header and footer, so the order you run them in does not matter. Script and style addresses get a version from the file's contents in `clean_patch.py`, so run it after changing any `.js` or `.css`.

`pixel-layers/` holds the parts of Pixel Layers this site uses: the tag format and color measuring (`core.js`), the buttons that show one group of markers (`groups.js`, data made by `site-build/room_tags.py`) and Tag your room (`tag-room.js`). There is no recognition and no model file here, and none may be added before the training-photo question in Pixel Layers' `models.json` is cleared.

Before publishing: `node --test site-build/tests/*.mjs`.
