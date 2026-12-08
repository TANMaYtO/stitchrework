/* 404. Plain words, two ways out, and a thread that stops mid-line. */
import { h, icon, svgEl } from '../dom.js';
import { button, kbd } from '../ui.js';

document.title = 'Page not found | Stitch';
const art = svgEl('svg', { class: 'lost-art', viewBox: '0 0 520 90', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'aria-hidden': 'true' },
  svgEl('path', { d: 'M4 70 C 80 70, 100 24, 190 24 S 300 64, 372 40', 'stroke-dasharray': '6 9' }),
  svgEl('path', { d: 'M372 40 L 430 22' }), svgEl('path', { d: 'M440 19 L 452 15', opacity: '0.45' }));

document.getElementById('app').replaceChildren(h('div', { class: 'lost' },
  h('a', { class: 'lost-brand', href: 'index.html', 'aria-label': 'Stitch, home' }, h('img', { src: 'assets/logo.png', alt: 'Stitch', width: '695', height: '211' })),
  h('main', { class: 'lost-main', id: 'main' },
    art,
    h('p', { class: 'eyebrow', text: 'Error 404' }),
    h('h1', { class: 'display', text: "We can't find that page." }),
    h('p', { class: 'page-sub', text: 'The link may be old, or the page may have moved. Go back to your leads, or find the one you were after.' }),
    h('div', { class: 'row lost-actions' }, button({ label: 'Go to Leads', variant: 'primary', iconName: 'leads', href: 'leads.html' }), button({ label: 'Go home', href: 'index.html' })),
    h('form', { class: 'find lost-find', role: 'search', action: 'leads.html', method: 'get' },
      icon('search'), h('label', { class: 'sr-only', for: 'lost-q', text: 'Find a lead by name, phone or LD number' }),
      h('input', { class: 'find-input', id: 'lost-q', name: 'q', type: 'search', placeholder: 'Find a lead by name, phone or LD number', autocomplete: 'off' }), kbd('Enter')))));
