/* Dev tool, not part of the product. Scans one document for text that fails
   WCAG AA contrast. It accounts for what the first prototype's scan missed:
   element opacity (a faded chip count measured fine because only `color` was
   read) and semi-transparent colours. Transitions are disabled first, because a
   scan taken mid-fade reads half-way colours and reports false failures. */
(function () {
  function parse(c) {
    const m = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 };
  }
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };

  window.__scan = function (doc) {
    const win = doc.defaultView;
    const st = doc.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    doc.head.appendChild(st);
    void doc.body.offsetHeight;

    const fails = []; let checked = 0;
    doc.body.querySelectorAll('*').forEach(el => {
      if (['SCRIPT', 'STYLE', 'SVG', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'ELLIPSE', 'TEXT'].includes(el.tagName.toUpperCase())) return;
      if (!el.getClientRects().length) return;
      if (el.closest('[hidden],[inert],.sr-only,[disabled],[aria-disabled="true"]')) return;
      const has = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!has) return;
      const cs = win.getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return;
      checked++;
      const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
      chain.reverse();
      let bg = { r: 255, g: 255, b: 255, a: 1 }, op = 1;
      chain.forEach(e => {
        const s = win.getComputedStyle(e);
        const b = parse(s.backgroundColor); if (b.a > 0) bg = over({ ...b, a: b.a * (e === el ? 1 : 1) }, bg);
        op *= parseFloat(s.opacity);
      });
      const fgRaw = parse(cs.color); fgRaw.a *= op;
      const fg = over(fgRaw, bg);
      const size = parseFloat(cs.fontSize);
      const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight) >= 700);
      const need = large ? 3 : 4.5;
      const r = ratio(fg, bg);
      if (r < need) fails.push({ t: el.textContent.trim().slice(0, 32), ratio: +r.toFixed(2), need, size: cs.fontSize, opacity: +op.toFixed(2), cls: (el.className || '').toString().slice(0, 28) });
    });
    st.remove();
    return { checked, fails: fails.length, sample: fails.slice(0, 5) };
  };
})();
