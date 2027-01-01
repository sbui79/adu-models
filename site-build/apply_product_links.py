#!/usr/bin/env python3
"""Turns pasted product URLs into product-links.js.

1. Open data/product-links.csv and paste a REAL, CHECKED Amazon product URL (with ?tag=homedesign0bc-20) into the last column.
2. Run:  python3 site-build/apply_product_links.py          (from the site folder)
3. Run:  node site-build/build_models.mjs .                 (rebuilds the model and guide pages)
The customizer reads product-links.js directly; the built pages bake the links in.

A pasted URL replaces the Amazon search link for that item on every model, look and page, so pick a product that suits
the item in general (neutral finish, common size). Rows left blank keep their search link.
Accepted: https://www.amazon.com/... URLs that carry tag=homedesign0bc-20, and https://amzn.to/ or https://a.co/ short links.
"""
import csv, json, os, re, sys
from urllib.parse import urlparse, parse_qs

TAG = 'homedesign0bc-20'
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
src = os.path.join(root, 'data', 'product-links.csv')
out = os.path.join(root, 'product-links.js')
keys = set(re.findall(r"\n  \['([a-z0-9]+)',", open(os.path.join(root, 'customize.html'), encoding='utf8').read()))

links, errors = {}, []
for n, row in enumerate(csv.reader(open(src, encoding='utf8')), 1):
    if n == 1 or not row:
        continue
    key, url = row[0].strip(), row[-1].strip()
    if not url:
        continue
    u = urlparse(url)
    host = (u.hostname or '').lower()
    if key not in keys:
        errors.append(f'line {n}: unknown item key "{key}"')
    elif u.scheme != 'https':
        errors.append(f'line {n} ({key}): URL must start with https://')
    elif host in ('amzn.to', 'a.co'):
        links[key] = url
    elif host in ('www.amazon.com', 'amazon.com'):
        if parse_qs(u.query).get('tag', [''])[0] != TAG:
            errors.append(f'line {n} ({key}): Amazon URL must include tag={TAG}')
        elif '/s' == u.path or u.path.startswith('/s/'):
            errors.append(f'line {n} ({key}): that is a search page, paste the product page (/dp/...)')
        else:
            links[key] = url
    else:
        errors.append(f'line {n} ({key}): only amazon.com, amzn.to or a.co links are accepted')

if errors:
    print('NOT written. Fix these rows first:'); print('\n'.join('  ' + e for e in errors)); sys.exit(1)
head = open(out, encoding='utf8').read().split('var PRODUCT_LINKS')[0]
open(out, 'w', encoding='utf8').write(head + 'var PRODUCT_LINKS=' + json.dumps(links, indent=1) + ';\n')
print(f'wrote {out} with {len(links)} product link(s); other items keep their search links')
