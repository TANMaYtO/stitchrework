/* Shared components. Each factory returns a DOM node (or a small controller).
   All text goes through textContent, so data is never parsed as HTML. */
import { h, icon, svgEl, qsa, param, clear } from './dom.js';
import { toneOf } from './data.js';

/* ------------------------------------------------------------- primitives */

export function button({ label, variant = 'secondary', size = 'md', iconName, trailingIcon, onClick, href, type = 'button', disabled, loading, ariaLabel, full, title, id, dataset }) {
  const cls = ['btn', 'btn-' + variant, 'btn-' + size, full ? 'btn-full' : '', !label && iconName ? 'btn-icon' : ''].filter(Boolean).join(' ');
  const kids = [
    iconName ? icon(iconName) : null,
    label ? h('span', { class: 'btn-label', text: label }) : null,
    trailingIcon ? icon(trailingIcon) : null,
    h('span', { class: 'btn-spinner', 'aria-hidden': 'true' })
  ];
  const props = { class: cls, id, title, 'aria-label': ariaLabel, dataset, onClick };
  let el;
  if (href) el = h('a', { ...props, href }, kids);
  else el = h('button', { ...props, type, disabled, 'aria-busy': loading ? 'true' : null }, kids);
  return el;
}
export function setLoading(btn, on, busyLabel) {
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
  btn.toggleAttribute('data-loading', !!on);
  const lab = btn.querySelector('.btn-label');
  if (lab) {
    if (on && busyLabel) { btn.dataset.idleLabel = lab.textContent; lab.textContent = busyLabel; }
    else if (!on && btn.dataset.idleLabel) { lab.textContent = btn.dataset.idleLabel; delete btn.dataset.idleLabel; }
  }
  if (btn.tagName === 'BUTTON') btn.disabled = !!on;
}

export function tag(label, { tone = 'neutral', iconName } = {}) {
  return h('span', { class: 'tag tag-' + tone }, iconName ? icon(iconName) : null, label);
}
export const avatar = (letter, size = 'md') => h('span', { class: 'avatar avatar-' + size, 'aria-hidden': 'true' }, letter);
export const kbd = text => h('kbd', { class: 'kbd' }, text);
export const stitch = () => h('div', { class: 'stitch', 'aria-hidden': 'true' });

/* ------------------------------------------------------- signature pieces */

/** The ruler meter: one tape tick per required detail. */
export function ruler({ total, filled, blocking = 0, showCount = true }) {
  const ticks = [];
  const missing = total - filled;
  for (let i = 0; i < filled; i++) ticks.push(h('span', { class: 'tick', dataset: { state: 'filled' } }));
  for (let i = 0; i < missing; i++) ticks.push(h('span', { class: 'tick', dataset: { state: i < blocking ? 'blocking' : 'missing' } }));
  const spoken = filled + ' of ' + total + ' required details filled' + (blocking ? ', ' + blocking + ' blocking' : '');
  return h('span', { class: 'ruler', role: 'img', 'aria-label': spoken },
    h('span', { class: 'ruler-ticks', 'aria-hidden': 'true' }, ticks),
    showCount ? h('span', { class: 'ruler-count', 'aria-hidden': 'true' }, filled + '/' + total) : null);
}

/** Serif lining numeral that says how far away a date is. Always paired with a word. */
export function countdown(ev, { size = 'row' } = {}) {
  const tone = toneOf(ev);
  if (ev === null || ev === undefined) {
    return h('span', { class: 'countdown countdown-' + size, dataset: { tone: 'none' } },
      h('span', { class: 'countdown-none', 'aria-hidden': 'true' }),
      h('span', { class: 'sr-only' }, 'No event date'));
  }
  const n = Math.abs(ev);
  const shown = n > 99 ? '99+' : String(n);
  let unit;
  if (ev === 0) unit = 'today';
  else if (ev < 0) unit = n === 1 ? 'day late' : 'days late';
  else unit = n === 1 ? 'day' : 'days';
  const spoken = ev === 0 ? 'Event is today' : ev < 0 ? n + (n === 1 ? ' day' : ' days') + ' late' : n + (n === 1 ? ' day' : ' days') + ' away';
  return h('span', { class: 'countdown countdown-' + size, dataset: { tone } },
    h('span', { class: (size === 'l' ? 'numeral-l' : size === 'xl' ? 'numeral-xl' : 'numeral') + ' countdown-n', 'aria-hidden': 'true' }, ev === 0 ? '0' : shown),
    h('span', { class: 'countdown-unit', 'aria-hidden': 'true' }, unit),
    h('span', { class: 'sr-only' }, spoken));
}

/** A stitched thread of steps. States: done, current, pending. */
export function thread({ steps, current, compact = false, label }) {
  const items = steps.map((s, i) => h('li', {
    class: 'thread-step',
    dataset: { state: i < current ? 'done' : i === current ? 'current' : 'pending' },
    'aria-current': i === current ? 'step' : null
  }, h('span', { class: 'thread-dot', 'aria-hidden': 'true' }), compact ? null : h('span', { class: 'thread-label' }, s)));
  return h('ol', {
    class: 'thread' + (compact ? ' thread-compact' : ''),
    'aria-label': label || 'Stage ' + (current + 1) + ' of ' + steps.length + ': ' + steps[current]
  }, items);
}

/* -------------------------------------------------------- filters & views */

export function chips({ items, value, onChange, label }) {
  const root = h('div', { class: 'chips', role: 'group', 'aria-label': label });
  const draw = () => {
    clear(root);
    for (const it of items) {
      root.append(h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(it.id === value),
        onClick: () => { value = it.id; draw(); onChange && onChange(it.id); }
      }, it.label, it.count !== undefined ? h('span', { class: 'chip-count' }, it.count) : null));
    }
  };
  draw();
  return root;
}

export function segmented({ items, value, onChange, label }) {
  const root = h('div', { class: 'segmented', role: 'group', 'aria-label': label });
  const draw = () => {
    clear(root);
    for (const it of items) {
      root.append(h('button', {
        type: 'button', class: 'seg', 'aria-pressed': String(it.id === value),
        onClick: () => { value = it.id; draw(); onChange && onChange(it.id); }
      }, it.iconName ? icon(it.iconName) : null, h('span', { text: it.label })));
    }
  };
  draw();
  return root;
}

/* ------------------------------------------------------------------ forms */

let uid = 0;
export const nextId = (p = 'f') => p + '-' + (++uid);

export function field({ label, hint, error, control, id, status, statusLevel }) {
  const hintId = hint ? id + '-hint' : null;
  const errId = error ? id + '-err' : null;
  if (control && (hintId || errId)) control.setAttribute('aria-describedby', [hintId, errId].filter(Boolean).join(' '));
  if (control && error) control.setAttribute('aria-invalid', 'true');
  return h('div', { class: 'field' },
    h('label', { class: 'field-label', for: id }, label, status ? h('span', { class: 'field-status', dataset: { level: statusLevel || 'plain' }, text: status }) : null),
    control,
    hint ? h('p', { class: 'field-hint', id: hintId, text: hint }) : null,
    error ? h('p', { class: 'field-error', id: errId }, icon('alert'), error) : null);
}

export function input({ id, type = 'text', value = '', placeholder, onInput, onChange, invalid, disabled, suffix, inputmode, name, autocomplete, list, required, onKeyDown }) {
  const el = h('input', {
    class: 'input', id, type, value, placeholder, inputmode, name, autocomplete, disabled, required,
    'aria-invalid': invalid ? 'true' : null, onInput, onChange, onKeydown: onKeyDown
  });
  if (!suffix) return el;
  return h('span', { class: 'input-wrap' }, el, h('span', { class: 'input-suffix', 'aria-hidden': 'true' }, suffix));
}
export function textarea({ id, value = '', placeholder, rows = 3, onInput }) {
  const el = h('textarea', { class: 'input textarea', id, placeholder, rows, onInput });
  el.value = value;
  return el;
}

/** Combobox-style listbox. No native select anywhere. */
export function listbox({ id, label, options, value = null, placeholder = 'Pick one', onChange, size = 'md' }) {
  const opts = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
  const root = h('div', { class: 'listbox listbox-' + size });
  const trigId = id || nextId('lb');
  const menuId = trigId + '-menu';
  const trigger = h('button', {
    type: 'button', class: 'listbox-trigger', id: trigId, role: 'combobox',
    'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': menuId, 'aria-label': label || null
  });
  const valueEl = h('span', { class: 'listbox-value' });
  trigger.append(valueEl, icon('chevron-down'));
  const menu = h('ul', { class: 'listbox-menu', id: menuId, role: 'listbox', tabindex: '-1', hidden: true, 'aria-label': label || null });
  const els = opts.map((o, i) => h('li', { class: 'listbox-option', role: 'option', id: menuId + '-' + i, 'aria-selected': 'false', dataset: { i } }, o.label));
  menu.append(...els);
  root.append(trigger, menu);

  let active = -1, buf = '', bufT = 0;
  const idx = () => opts.findIndex(o => o.value === value);
  const paint = () => {
    const sel = opts[idx()];
    valueEl.textContent = sel ? sel.label : placeholder;
    valueEl.classList.toggle('is-placeholder', !sel);
    els.forEach((e, i) => e.setAttribute('aria-selected', String(i === idx())));
  };
  const mark = i => {
    active = i;
    els.forEach((e, n) => e.dataset.active = String(n === i));
    if (els[i]) { trigger.setAttribute('aria-activedescendant', els[i].id); els[i].scrollIntoView({ block: 'nearest' }); }
  };
  const open = () => { menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); mark(Math.max(0, idx())); };
  const shut = (refocus) => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); trigger.removeAttribute('aria-activedescendant'); if (refocus) trigger.focus(); };
  const pick = i => { value = opts[i].value; paint(); shut(true); onChange && onChange(value); };

  trigger.addEventListener('click', () => (menu.hidden ? open() : shut()));
  els.forEach((e, i) => e.addEventListener('click', () => pick(i)));
  els.forEach((e, i) => e.addEventListener('mousemove', () => mark(i)));
  root.addEventListener('keydown', e => {
    const isOpen = !menu.hidden;
    if (e.key === 'Escape' && isOpen) { e.preventDefault(); shut(true); return; }
    if (e.key === 'Tab' && isOpen) { shut(); return; }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      if (!isOpen) { open(); return; }
      mark(Math.min(Math.max(active + (e.key === 'ArrowDown' ? 1 : -1), 0), opts.length - 1)); return;
    }
    if (isOpen && e.key === 'Home') { e.preventDefault(); mark(0); return; }
    if (isOpen && e.key === 'End') { e.preventDefault(); mark(opts.length - 1); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      if (isOpen) { e.preventDefault(); if (active >= 0) pick(active); }
      return;
    }
    if (e.key.length === 1 && /\S/.test(e.key)) {            // typeahead
      clearTimeout(bufT); buf += e.key.toLowerCase(); bufT = setTimeout(() => (buf = ''), 600);
      const hit = opts.findIndex(o => o.label.toLowerCase().startsWith(buf));
      if (hit >= 0) { if (menu.hidden) open(); mark(hit); }
    }
  });
  document.addEventListener('click', e => { if (!root.contains(e.target)) shut(); });
  paint();
  root.getValue = () => value;
  root.setValue = v => { value = v; paint(); };
  return root;
}

export function switchEl({ label, checked = false, onChange, id }) {
  const el = h('button', {
    type: 'button', class: 'switch', role: 'switch', id, 'aria-checked': String(checked), 'aria-label': label,
    onClick: () => { checked = !checked; el.setAttribute('aria-checked', String(checked)); onChange && onChange(checked); }
  }, h('span', { class: 'switch-knob', 'aria-hidden': 'true' }));
  return el;
}

/* ------------------------------------------------------------------- tabs */

export function tabs({ items, value, label, onChange }) {
  const root = h('div', { class: 'tabs' });
  const list = h('div', { class: 'tablist', role: 'tablist', 'aria-label': label });
  const panels = h('div', { class: 'tabpanels' });
  const btns = [], pans = [];
  const sid = nextId('tabs');
  items.forEach((it, i) => {
    const b = h('button', {
      type: 'button', class: 'tab', role: 'tab', id: sid + '-t' + i, 'aria-controls': sid + '-p' + i,
      'aria-selected': 'false', tabindex: '-1'
    }, it.label, it.count !== undefined ? h('span', { class: 'tab-count' }, it.count) : null);
    const p = h('div', { class: 'tabpanel', role: 'tabpanel', id: sid + '-p' + i, 'aria-labelledby': sid + '-t' + i, tabindex: '0', hidden: true }, it.panel);
    btns.push(b); pans.push(p);
    b.addEventListener('click', () => select(i, false));
    b.addEventListener('keydown', e => {
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % items.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = items.length - 1;
      if (n !== null) { e.preventDefault(); select(n, true); }
    });
  });
  function select(i, focus) {
    btns.forEach((b, n) => { b.setAttribute('aria-selected', String(n === i)); b.tabIndex = n === i ? 0 : -1; pans[n].hidden = n !== i; });
    if (focus) btns[i].focus();
    onChange && onChange(items[i].id);
  }
  list.append(...btns); panels.append(...pans); root.append(list, panels);
  select(Math.max(0, items.findIndex(x => x.id === value)), false);
  return { el: root, select: id => select(items.findIndex(x => x.id === id), false), setCount: (id, c) => { const b = btns[items.findIndex(x => x.id === id)]; const n = b && b.querySelector('.tab-count'); if (n) n.textContent = c; } };
}

/* ---------------------------------------------------------------- layers */

const layers = [];
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const visible = el => el.getClientRects().length > 0;

function syncInert() {
  const app = document.getElementById('app');
  if (app) app.inert = layers.length > 0;
  layers.forEach((l, i) => { l.el.inert = i < layers.length - 1; if (l.scrim) l.scrim.inert = true; });
  document.body.style.overflow = layers.length ? 'hidden' : '';
}

function pushLayer({ el, scrim, onClose, opener }) {
  const layer = { el, scrim, onClose, opener: opener || document.activeElement };
  layers.push(layer);
  document.body.append(...(scrim ? [scrim, el] : [el]));
  syncInert();
  requestAnimationFrame(() => {
    el.dataset.open = 'true'; if (scrim) scrim.dataset.open = 'true';
    const auto = el.querySelector('[data-autofocus]') || qsa(FOCUSABLE, el).filter(visible)[0] || el;
    auto.focus();
  });
  return layer;
}
function popLayer(layer) {
  const i = layers.indexOf(layer);
  if (i < 0) return;
  layers.splice(i, 1);
  layer.el.dataset.open = 'false';
  if (layer.scrim) layer.scrim.dataset.open = 'false';
  setTimeout(() => { layer.el.remove(); layer.scrim && layer.scrim.remove(); }, 220);
  syncInert();
  layer.onClose && layer.onClose();
  if (layer.opener && document.contains(layer.opener)) layer.opener.focus();
}

document.addEventListener('keydown', e => {
  const top = layers[layers.length - 1];
  if (!top) return;
  if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); popLayer(top); return; }
  if (e.key !== 'Tab') return;
  const f = qsa(FOCUSABLE, top.el).filter(visible);
  if (!f.length) { e.preventDefault(); return; }
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/** A right-hand drawer. Returns { close, body, el }. */
export function openDrawer({ label, content, onClose, opener, wide = true }) {
  const scrim = h('div', { class: 'scrim' });
  const el = h('aside', { class: 'drawer' + (wide ? ' drawer-wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, content);
  const layer = pushLayer({ el, scrim, onClose, opener });
  scrim.addEventListener('click', () => popLayer(layer));
  return { el, close: () => popLayer(layer) };
}

/** A centred dialog. actions: nodes placed in the footer. */
export function openDialog({ title, body, actions, onClose, opener, tone }) {
  const tid = nextId('dlg');
  const scrim = h('div', { class: 'scrim' });
  const el = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid, dataset: { tone: tone || 'default' } },
    h('h2', { class: 'display-m dialog-title', id: tid, text: title }),
    h('div', { class: 'dialog-body' }, body),
    h('div', { class: 'dialog-actions' }, actions));
  const layer = pushLayer({ el, scrim, onClose, opener });
  scrim.addEventListener('click', () => popLayer(layer));
  return { el, close: () => popLayer(layer) };
}

/** Confirm: the title asks, the confirm button restates the action and object. */
export function confirmDialog({ title, body, confirmLabel, danger = false, onConfirm, opener }) {
  let dlg;
  const ok = button({ label: confirmLabel, variant: danger ? 'danger' : 'primary', onClick: () => { dlg.close(); onConfirm && onConfirm(); } });
  const cancel = button({ label: 'Cancel', variant: 'secondary', onClick: () => dlg.close() });
  dlg = openDialog({ title, body, actions: [cancel, ok], opener, tone: danger ? 'danger' : 'default' });
  return dlg;
}

/* --------------------------------------------------------------- popover */

let openPop = null;
export function closePopover() {
  if (!openPop) return;
  const { el, anchor, onDoc, onKey } = openPop;
  document.removeEventListener('pointerdown', onDoc, true);
  document.removeEventListener('keydown', onKey, true);
  el.remove();
  anchor.setAttribute('aria-expanded', 'false');
  openPop = null;
  return anchor;
}
export function togglePopover({ anchor, content, label, align = 'right', wide = false }) {
  if (openPop && openPop.anchor === anchor) { closePopover(); anchor.focus(); return; }
  closePopover();
  const el = h('div', { class: 'popover' + (wide ? ' popover-wide' : ''), role: 'dialog', 'aria-label': label, tabindex: '-1' }, content);
  document.body.append(el);
  const r = anchor.getBoundingClientRect();
  el.style.setProperty('--pop-top', (r.bottom + 8) + 'px');
  if (align === 'right') el.style.setProperty('--pop-right', Math.max(8, window.innerWidth - r.right) + 'px');
  else el.style.setProperty('--pop-left', Math.max(8, r.left) + 'px');
  el.dataset.align = align;
  anchor.setAttribute('aria-expanded', 'true');
  const onDoc = e => { if (!el.contains(e.target) && !anchor.contains(e.target)) closePopover(); };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const a = closePopover(); a && a.focus(); } };
  document.addEventListener('pointerdown', onDoc, true);
  document.addEventListener('keydown', onKey, true);
  openPop = { el, anchor, onDoc, onKey };
  requestAnimationFrame(() => { el.dataset.open = 'true'; el.focus(); });
  return el;
}

/* ------------------------------------------------------------------ toast */

export function toast(message, tone = 'ok') {
  let box = document.getElementById('toasts');
  if (!box) { box = h('div', { id: 'toasts', class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(box); }
  const t = h('div', { class: 'toast', dataset: { tone } }, icon(tone === 'error' ? 'alert' : 'check'), h('span', { text: message }));
  box.append(t);
  requestAnimationFrame(() => (t.dataset.open = 'true'));
  setTimeout(() => { t.dataset.open = 'false'; setTimeout(() => t.remove(), 260); }, 4000);
}

/* --------------------------------------------------------- state surfaces */

/** The one empty-state piece. The illustration is a needle with a thread that is not yet pulled through. */
export function emptyState({ title, body, actions, kind = 'first' }) {
  const art = svgEl('svg', { class: 'empty-art', viewBox: '0 0 120 48', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' },
    svgEl('path', { d: 'M8 36 C 30 36, 34 12, 56 12', 'stroke-dasharray': '4 5' }),
    svgEl('path', { d: 'M56 12 L 108 12' }),
    svgEl('ellipse', { cx: '100', cy: '12', rx: '2.4', ry: '4.2' }));
  return h('div', { class: 'empty', dataset: { kind } },
    art,
    h('h3', { class: 'display-m empty-title', text: title }),
    h('p', { class: 'empty-body', text: body }),
    actions && actions.length ? h('div', { class: 'empty-actions' }, actions) : null);
}

export function skeletonRows(n = 6, { cols = 1 } = {}) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    rows.push(h('div', { class: 'skeleton-row', 'aria-hidden': 'true' },
      h('span', { class: 'skeleton skeleton-lg' }),
      h('span', { class: 'skeleton skeleton-md', style: { '--skeleton-w': (55 + ((i * 17) % 35)) + '%' } }),
      cols > 1 ? h('span', { class: 'skeleton skeleton-sm' }) : null));
  }
  return h('div', { class: 'skeletons', role: 'status', 'aria-label': 'Loading' },
    h('span', { class: 'sr-only', text: 'Loading' }), rows);
}

export function banner({ tone = 'warn', title, body, actions, iconName }) {
  return h('div', { class: 'banner', role: tone === 'error' ? 'alert' : 'status', dataset: { tone } },
    icon(iconName || (tone === 'error' ? 'alert' : 'info')),
    h('div', { class: 'banner-text' }, h('p', { class: 'label', text: title }), body ? h('p', { class: 'secondary', text: body }) : null),
    actions && actions.length ? h('div', { class: 'banner-actions' }, actions) : null);
}

/** Technical details: raw provider text lives here, never in the first sentence. */
export function details(summary, raw) {
  return h('details', { class: 'details' },
    h('summary', null, summary),
    h('pre', { class: 'details-raw', text: raw }));
}

/* ---------------------------------------------------------------- layout */

export function pageHeader({ eyebrow, title, sub, actions }) {
  /* A header with an eyebrow (Home, the design system) is the big one. Every working screen
     gets the compact one, so the work starts higher on the page. */
  return h('header', { class: eyebrow ? 'page-head' : 'page-head page-head-compact' },
    h('div', { class: 'page-head-text' },
      eyebrow ? h('p', { class: 'eyebrow', text: eyebrow }) : null,
      h('h1', { class: 'display page-title', text: title }),
      sub ? h('p', { class: 'page-sub', text: sub }) : null),
    actions && actions.length ? h('div', { class: 'page-actions' }, actions) : null);
}

export function groupHeader({ label, count, note, tone }) {
  return h('div', { class: 'group-head', dataset: { tone: tone || 'default' } },
    h('h2', { class: 'group-title' }, label, h('span', { class: 'group-count', text: count })),
    note ? h('p', { class: 'group-note', text: note }) : null,
    h('span', { class: 'stitch', 'aria-hidden': 'true' }));
}

/** Adds fade cues on any side of a horizontal scroller that hides content. */
export function scrollFade(scroller, wrap) {
  const update = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    wrap.dataset.fadeLeft = String(scroller.scrollLeft > 4);
    wrap.dataset.fadeRight = String(max > 4 && scroller.scrollLeft < max - 4);
  };
  scroller.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  requestAnimationFrame(update);
  return update;
}

export function copyButton(text, what) {
  return button({
    iconName: 'copy', variant: 'ghost', size: 'sm', ariaLabel: 'Copy ' + what,
    onClick: async () => { try { await navigator.clipboard.writeText(text); } catch (e) { /* clipboard may be blocked */ } toast(what + ' copied'); }
  });
}

/** Reads ?state= and renders the matching surface. */
export const stateOf = () => param('state', 'normal');
