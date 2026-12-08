/* Dev tool. Lists elements that stick out past the viewport and are NOT inside a
   scroll container, which is what makes the whole page scroll sideways. */
window.__offenders = function (doc, width) {
  const win = doc.defaultView, out = [];
  doc.body.querySelectorAll('*').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || r.right <= width + 1) return;
    for (let p = el.parentElement; p && p !== doc.documentElement; p = p.parentElement) {
      const o = win.getComputedStyle(p).overflowX;
      if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return;
    }
    if (win.getComputedStyle(el).position === 'fixed') return;
    out.push({ tag: el.tagName.toLowerCase(), cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 40), right: Math.round(r.right), w: Math.round(r.width) });
  });
  out.sort((a, b) => b.right - a.right);
  return out.slice(0, 6);
};
