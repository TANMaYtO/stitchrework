/* DOM helpers. Everything is built with createElement / createElementNS and
   textContent, so no data value is ever parsed as HTML. Icons are drawn from
   fixed shape descriptors below, never from strings that are injected. */

const SVG_NS = 'http://www.w3.org/2000/svg';

function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
}

/** h('div', { class: 'x', onClick: fn, 'aria-label': 'y' }, child, 'text') */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'style') for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
      else if (k.length > 2 && k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, kids);
  return el;
}

export function clear(el) { el.replaceChildren(); return el; }
export const qs = (sel, root = document) => root.querySelector(sel);
export const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];
export const param = (name, fallback = null) => new URLSearchParams(location.search).get(name) ?? fallback;

/* ----------------------------------------------------------------- icons
   Descriptors: p:<path d>   c:cx,cy,r   r:x,y,w,h,rx   l:x1,y1,x2,y2
   A trailing ;key=value adds an attribute, for example ;da=3 3 (dash array). */
const ICONS = {
  home: ['p:M3 11l9-8 9 8', 'p:M5 10v10h14V10', 'p:M10 20v-6h4v6'],
  leads: ['c:9,8,3.5', 'p:M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6', 'p:M16 4.6a3.5 3.5 0 0 1 0 6.8', 'p:M18 14.3c2.2.7 3.5 2.6 3.5 5.7'],
  orders: ['p:M21 8l-9-5-9 5v8l9 5 9-5V8z', 'p:M3 8l9 5 9-5', 'p:M12 13v8'],
  products: ['p:M3 12V4h8l10 10-8 8L3 12z', 'c:7.5,8.5,1.2'],
  gaps: ['c:12,12,9;da=3.2 3.2'],
  chats: ['p:M7.9 20A9 9 0 1 0 4 16.1L2 22Z'],
  dispatch: ['p:M1 6h13v11H1z', 'p:M14 9h4l4 4v4h-8', 'c:5.5,18,2', 'c:17.5,18,2'],
  live: ['p:M3 12h4l3-8 4 16 3-8h4'],
  mail: ['r:3,5,18,14,2', 'p:M3 7l9 6 9-6'],
  settings: ['p:M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1', 'c:15,6,2', 'c:9,12,2', 'c:17,18,2'],
  search: ['c:11,11,7', 'l:21,21,16.5,16.5'],
  plus: ['p:M12 5v14M5 12h14'],
  moon: ['p:M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z'],
  sun: ['c:12,12,4', 'p:M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41'],
  bell: ['p:M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'p:M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  check: ['p:M20 6 9 17l-5-5'],
  x: ['p:M18 6 6 18M6 6l12 12'],
  'chevron-right': ['p:m9 18 6-6-6-6'],
  'chevron-left': ['p:m15 18-6-6 6-6'],
  'chevron-down': ['p:m6 9 6 6 6-6'],
  'chevron-up': ['p:m18 15-6-6-6 6'],
  alert: ['p:M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z', 'p:M12 9v4M12 17h.01'],
  clock: ['c:12,12,9', 'p:M12 7v5l3 2'],
  'arrow-down': ['p:M12 5v14', 'p:m19 12-7 7-7-7'],
  'arrow-up': ['p:M12 19V5', 'p:m5 12 7-7 7 7'],
  calendar: ['r:3,4,18,18,2', 'p:M16 2v4M8 2v4M3 10h18'],
  list: ['p:M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
  board: ['r:3,4,5,16,1', 'r:10,4,5,10,1', 'r:17,4,4,13,1'],
  upload: ['p:M12 16V4', 'p:m7 9 5-5 5 5', 'p:M4 16v4h16v-4'],
  file: ['p:M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z', 'p:M14 3v6h6'],
  copy: ['r:9,9,12,12,2', 'p:M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
  lock: ['r:4,11,16,10,2', 'p:M8 11V7a4 4 0 0 1 8 0v4'],
  undo: ['p:M3 7v6h6', 'p:M3 13a9 9 0 1 0 3-7.7L3 8'],
  refresh: ['p:M21 12a9 9 0 1 1-3-6.7L21 8', 'p:M21 3v5h-5'],
  eye: ['p:M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', 'c:12,12,3'],
  'eye-off': ['p:M3 3l18 18', 'p:M10.6 6.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4', 'p:M6.6 6.7C3.7 8.5 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.2-1'],
  more: ['c:5,12,1', 'c:12,12,1', 'c:19,12,1'],
  user: ['c:12,8,4', 'p:M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8'],
  link: ['p:M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7', 'p:M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'],
  info: ['c:12,12,9', 'p:M12 16v-4M12 8h.01'],
  trash: ['p:M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6', 'p:M10 11v6M14 11v6'],
  send: ['p:M22 2 11 13', 'p:M22 2l-7 20-4-9-9-4z'],
  pin: ['p:M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z', 'c:12,9,2.5'],
  filter: ['p:M3 5h18l-7 8v6l-4 2v-8z'],
  edit: ['p:M12 20h9', 'p:M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  wifi: ['p:M5 12.5a10 10 0 0 1 14 0', 'p:M8.5 16a5 5 0 0 1 7 0', 'p:M12 20h.01'],
  menu: ['p:M4 6h16M4 12h16M4 18h16']
};

function shape(spec) {
  const [main, ...attrs] = spec.split(';');
  const kind = main.slice(0, 1);
  const body = main.slice(2);
  let el;
  if (kind === 'p') {
    el = document.createElementNS(SVG_NS, 'path'); el.setAttribute('d', body);
  } else if (kind === 'c') {
    const [cx, cy, r] = body.split(',');
    el = document.createElementNS(SVG_NS, 'circle');
    el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('r', r);
  } else if (kind === 'r') {
    const [x, y, w, hh, rx] = body.split(',');
    el = document.createElementNS(SVG_NS, 'rect');
    el.setAttribute('x', x); el.setAttribute('y', y); el.setAttribute('width', w); el.setAttribute('height', hh); el.setAttribute('rx', rx);
  } else {
    const [x1, y1, x2, y2] = body.split(',');
    el = document.createElementNS(SVG_NS, 'line');
    el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2);
  }
  for (const a of attrs) {
    const [k, v] = a.split('=');
    el.setAttribute(k === 'da' ? 'stroke-dasharray' : k, v);
  }
  return el;
}

/** An inline SVG icon: 24 viewBox, 2 stroke, currentColor. Decorative unless labelled. */
export function icon(name, extraClass = '', label = null) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', ('icon ' + extraClass).trim());
  if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); }
  else svg.setAttribute('aria-hidden', 'true');
  for (const spec of ICONS[name] || []) svg.append(shape(spec));
  return svg;
}

/** Any SVG element, built with the namespace. svgEl('rect', { x: 1 }) */
export function svgEl(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  append(el, kids);
  return el;
}

export const wait = ms => new Promise(r => setTimeout(r, ms));
