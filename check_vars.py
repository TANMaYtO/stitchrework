#!/usr/bin/env python3
"""Fail if any CSS variable is used but never defined.

CSS silently ignores an undefined variable, so a typo or a wrong name does not
error: the declaration just does nothing. That is how the first prototype shipped
hover states and font weights that never worked. This gate makes it loud.

Usage:  python workroom/check_vars.py
Exit 0 when every var(--x) used in css/ and js/ is defined somewhere in css/.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
DEFINE = re.compile(r'(--[a-zA-Z0-9-]+)\s*:')
USE = re.compile(r'var\(\s*(--[a-zA-Z0-9-]+)\s*(,)?')

defined = set()
for f in (ROOT / 'css').glob('*.css'):
    defined |= set(DEFINE.findall(f.read_text(encoding='utf-8')))
# JS may define a variable at runtime: el.style.setProperty('--x', ...)
for f in (ROOT / 'js').rglob('*.js'):
    defined |= set(re.findall(r"setProperty\(\s*'(--[a-zA-Z0-9-]+)'", f.read_text(encoding='utf-8')))
    defined |= set(re.findall(r"'(--[a-zA-Z0-9-]+)'\s*:", f.read_text(encoding='utf-8')))

problems = []
files = list((ROOT / 'css').glob('*.css')) + list(ROOT.rglob('*.js')) + list(ROOT.glob('*.html'))
for f in files:
    if f.name == 'tokens.css':
        continue
    text = f.read_text(encoding='utf-8')
    for m in USE.finditer(text):
        name, has_fallback = m.group(1), bool(m.group(2))
        if name not in defined:
            line = text.count('\n', 0, m.start()) + 1
            kind = 'undefined (has a fallback, which hides the bug)' if has_fallback else 'undefined'
            problems.append(f'{f.relative_to(ROOT)}:{line}: {name} is {kind}')

used_total = sum(len(USE.findall(f.read_text(encoding='utf-8'))) for f in files if f.name != 'tokens.css')
print(f'{len(defined)} variables defined, {used_total} uses checked')
if problems:
    print('\n'.join(problems))
    print(f'FAIL: {len(problems)} undefined variable use(s)')
    sys.exit(1)
print('OK: every variable used is defined')
