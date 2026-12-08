#!/usr/bin/env python3
"""Writes every page's HTML from one template, so the head never drifts.
Run:  python workroom/build_pages.py
Each page is a shell (#app) plus one module in js/pages/."""
from pathlib import Path

ROOT = Path(__file__).parent

TEMPLATE = """<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | Stitch</title>
<link rel="preload" href="assets/fonts/hanken-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/shell.css">
<link rel="stylesheet" href="css/components.css">
<link rel="stylesheet" href="css/pages.css">
<link rel="stylesheet" href="css/pages-data.css">
<link rel="stylesheet" href="css/pages-ops.css">
<script src="js/theme.js"></script>
</head>
<body{body_class}>
<div id="app"><p class="noscript-note">Stitch needs JavaScript to run this design test.</p></div>
<script type="module" src="js/pages/{module}.js"></script>
</body>
</html>
"""

PAGES = [
    ('index.html', 'Home', 'home', ''),
    ('leads.html', 'Leads', 'leads', ''),
    ('lead-new.html', 'Add a lead', 'lead-new', ''),
    ('gaps.html', 'Gaps', 'gaps', ''),
    ('orders.html', 'Orders', 'orders', ''),
    ('products.html', 'Products', 'products', ''),
    ('chats.html', 'Chats', 'chats', ''),
    ('dispatches.html', 'Dispatches', 'dispatches', ''),
    ('mail.html', 'E-mails', 'mail', ''),
    ('live.html', 'Live feed', 'live', ''),
    ('settings.html', 'Settings', 'settings', ''),
    ('login.html', 'Sign in', 'login', ' class="bare"'),
    ('404.html', 'Page not found', 'notfound', ' class="bare"'),
    ('system.html', 'Design system', 'system', ''),
]

made = []
for fname, title, module, body_class in PAGES:
    if not (ROOT / 'js' / 'pages' / f'{module}.js').exists():
        continue  # only emit pages whose module exists yet
    (ROOT / fname).write_text(TEMPLATE.format(title=title, module=module, body_class=body_class), encoding='utf-8')
    made.append(fname)
print('wrote', len(made), 'pages:', ', '.join(made))
