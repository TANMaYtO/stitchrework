/* Home: the daily brief. Bands of different shapes, not a grid of equal cards:
   a ledger (the worklist), a ledger of figures, a tape, ranked bars, a short
   list and a status panel. */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { LEADS, byUrgency, leadMeter, displayName, FIELD, homeStats, fmtLongDate, fmtWeekdayDay, money, STAGES, AI_NOTICES, CHATS, TOTALS, toneOf, fmtDay } from '../data.js';
import { button, countdown, tag, pageHeader, emptyState, skeletonRows, banner, details, scrollFade, togglePopover, closePopover } from '../ui.js';
import { wireLeadLinks, openFromUrl, openRecord } from '../record.js';

const { main, state } = mountShell({ current: 'home', title: 'Home' });
const stats = homeStats(state);
const num = n => Number(n).toLocaleString('en-IN');

const urgent = LEADS.filter(l => l.ev !== null && l.ev <= 7 && l.missing.length).length;
main.append(pageHeader({
  eyebrow: fmtLongDate(0),
  title: 'Good afternoon, Admin.',
  sub: state === 'empty'
    ? 'Nothing needs you right now. New enquiries will appear here as customers message you.'
    : state === 'loading'
    ? 'Working out what needs you.'
    : urgent + ' leads need you before their events. ' + num(TOTALS.gaps) + ' details are still missing.',
  actions: [
    button({ label: 'Fill from a chat', iconName: 'chats', href: 'chats.html' }),
    button({ label: 'Orders board', iconName: 'orders', href: 'orders.html' })
  ]
}));

/* -------------------------------------------------------------- bands */

function workRow(l) {
  const m = leadMeter(l);
  const labels = l.missing.map(k => FIELD[k].label);
  const extra = labels.length - 3;
  return h('a', { class: 'work-row', href: 'leads.html?lead=' + l.id, dataset: { lead: l.id } },
    h('div', { class: 'work-when' }, countdown(l.ev)),
    h('div', { class: 'work-who' },
      h('span', { class: 'work-name label truncate', text: displayName(l) }),
      h('span', { class: 'work-id' }, l.name ? h('span', { class: 'meta', text: l.phone }) : null, h('span', { class: 'mono', text: l.id }))),
    h('div', { class: 'work-missing' },
      labels.slice(0, 3).map(t => tag(t, { tone: 'plain' })),
      extra > 0 ? tag('+' + extra, { tone: 'plain' }) : null,
      m.blocking ? tag(m.blocking + ' blocking', { tone: 'late', iconName: 'lock' }) : null),
    h('span', { class: 'work-go', 'aria-hidden': 'true' }, icon('chevron-right')));
}

function worklist() {
  const sec = h('section', { class: 'span-8', 'aria-labelledby': 'wl-title' },
    h('div', { class: 'band-head' },
      h('h2', { class: 'display-m', id: 'wl-title', text: 'Close these first' }),
      h('p', { class: 'meta', text: 'Blocked leads first, then the nearest event.' }),
      h('a', { class: 'band-link', href: 'gaps.html' }, 'All gaps', icon('chevron-right'))));
  if (state === 'empty') {
    sec.append(emptyState({ kind: 'cleared', title: "You're all caught up", body: 'Every lead has what it needs for its stage. New gaps appear here when a lead moves to a stage that asks for more.' }));
    return sec;
  }
  const rows = byUrgency(LEADS).filter(l => l.missing.length).slice(0, 6);
  sec.append(h('div', { class: 'ledger' }, rows.map(workRow)));
  return sec;
}

function figures() {
  const rows = [
    [num(stats.open), 'open leads', 'leads.html', null],
    [num(stats.gaps), 'details missing', 'gaps.html', 'due'],
    [num(stats.blocking), 'leads blocked', 'gaps.html', stats.blocking ? 'late' : null],
    [num(stats.events), 'events in 30 days', 'leads.html', null],
    [num(stats.orders), 'orders in progress', 'orders.html', null],
    [money(stats.balance), 'to collect', 'orders.html', null],
    [num(stats.shipped), 'shipped this week', 'dispatches.html', null]
  ];
  return h('section', { class: 'span-4', 'aria-labelledby': 'fig-title' },
    h('div', { class: 'band-head' }, h('h2', { class: 'display-m', id: 'fig-title', text: 'Today' })),
    h('div', { class: 'figures' }, rows.map(([v, label, href, tone]) =>
      h('a', { class: 'figure-row', href, dataset: { tone: tone || 'none' } },
        h('span', { class: 'figure-label', text: label }),
        h('span', { class: 'numeral figure-value', text: v })))));
}

/* The tape: a measuring tape for the next 30 days. Today is the zero mark. */
function tape() {
  const FROM = -7, TO = 30, SPAN = TO - FROM;
  const pct = d => ((d - FROM) / SPAN) * 100;
  const events = LEADS.filter(l => l.ev !== null && l.ev >= FROM && l.ev <= TO);
  const sec = h('section', { class: 'band', 'aria-labelledby': 'tape-title' },
    h('div', { class: 'band-head' },
      h('h2', { class: 'display-m', id: 'tape-title', text: 'The next 30 days' }),
      h('p', { class: 'meta', text: events.length ? events.length + ' events. Pins to the left of today are overdue.' : 'No events yet.' }),
      h('a', { class: 'band-link', href: 'leads.html' }, 'All leads', icon('chevron-right'))));
  if (state === 'empty' || !events.length) {
    sec.append(emptyState({ kind: 'first', title: 'No events in the next 30 days', body: 'Add an event date to a lead and it appears here as a pin on the tape, so you can see what is coming.' }));
    return sec;
  }
  const track = h('div', { class: 'tape-track', role: 'group', 'aria-label': 'Events from 7 days ago to 30 days ahead' });
  track.append(h('span', { class: 'tape-rail', 'aria-hidden': 'true' }), h('span', { class: 'tape-zone', style: { '--p': pct(0) }, 'aria-hidden': 'true' }));
  for (let d = FROM; d <= TO; d++) {
    const major = d % 7 === 0;
    track.append(h('span', { class: 'tape-tick', dataset: { major: String(major) }, style: { '--p': pct(d) }, 'aria-hidden': 'true' }));
    if (major && d !== 0) track.append(h('span', { class: 'tape-label', style: { '--p': pct(d) }, 'aria-hidden': 'true' }, fmtDay(d)));
  }
  track.append(h('span', { class: 'tape-today', style: { '--p': pct(0) }, 'aria-hidden': 'true' }), h('span', { class: 'tape-today-label', style: { '--p': pct(0) }, 'aria-hidden': 'true' }, 'Today'));

  const byDay = new Map();
  events.forEach(l => { if (!byDay.has(l.ev)) byDay.set(l.ev, []); byDay.get(l.ev).push(l); });
  byDay.forEach((list, day) => {
    const pin = h('button', {
      type: 'button', class: 'tape-pin', dataset: { tone: toneOf(day) }, style: { '--p': pct(day) },
      'aria-label': fmtDay(day) + ': ' + list.map(displayName).join(', '), 'aria-haspopup': list.length > 1 ? 'dialog' : null, 'aria-expanded': list.length > 1 ? 'false' : null,
      onClick: () => {
        if (list.length === 1) { openRecord(list[0].id, pin); return; }
        const content = h('div', null,
          h('p', { class: 'pin-head label', text: fmtDay(day) }),
          h('ul', { class: 'pin-list' }, list.map(l => h('li', null, h('a', { href: 'leads.html?lead=' + l.id, onClick: e => { e.preventDefault(); closePopover(); openRecord(l.id, pin); } }, h('span', { text: displayName(l) }), countdown(l.ev, { size: 'row' }))))));
        togglePopover({ anchor: pin, content, label: 'Events on ' + fmtDay(day), align: 'left' });
      }
    }, list.length > 1 ? String(list.length) : '');
    track.append(pin);
  });

  const scroller = h('div', { class: 'tape-scroll' }, track);
  const wrap = h('div', { class: 'fade-wrap' }, scroller);
  scrollFade(scroller, wrap);

  const upcoming = events.filter(l => l.ev >= 0).sort((a, b) => a.ev - b.ev).slice(0, 3);
  const next = h('ul', { class: 'tape-next' }, upcoming.map(l => h('li', null,
    h('span', { class: 'when', text: fmtWeekdayDay(l.ev) }),
    h('a', { href: 'leads.html?lead=' + l.id, dataset: { lead: l.id }, text: displayName(l) }),
    h('span', { class: 'meta', text: l.ev === 0 ? 'today' : l.ev + (l.ev === 1 ? ' day away' : ' days away') }))));
  sec.append(wrap, next);
  return sec;
}

function pipeline() {
  const raw = STAGES.slice(0, 5).map((s, i) => LEADS.filter(l => l.stage === i).length);
  const sum = raw.reduce((a, b) => a + b, 0);
  const counts = raw.map(r => Math.round((r / sum) * TOTALS.leads));
  counts[0] += TOTALS.leads - counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts);
  return h('section', { class: 'span-5', 'aria-labelledby': 'pipe-title' },
    h('div', { class: 'panel' },
      h('div', null, h('h2', { class: 'display-m', id: 'pipe-title', text: 'Where leads are' }), h('p', { class: 'meta', text: 'Open leads by stage, scaled to ' + num(TOTALS.leads) + '.' })),
      h('ul', { class: 'pipe', 'aria-label': 'Open leads by stage' }, counts.map((c, i) => h('li', { class: 'pipe-row' },
        h('span', { class: 'secondary', text: STAGES[i] }),
        h('span', { class: 'pipe-bar', 'aria-hidden': 'true' }, h('span', { class: 'pipe-fill', style: { '--w': (c / max) * 100 } })),
        h('span', { class: 'pipe-n', text: num(c) })))),
      h('a', { class: 'panel-foot band-link', href: 'leads.html' }, 'Open the board', icon('chevron-right'))));
}

function chatsWaiting() {
  const list = state === 'empty' ? [] : CHATS.filter(c => !c.leadId || c.unread).slice(0, 3);
  return h('section', { class: 'span-4', 'aria-labelledby': 'cw-title' },
    h('div', { class: 'panel' },
      h('div', null, h('h2', { class: 'display-m', id: 'cw-title', text: 'Chats waiting' }), h('p', { class: 'meta', text: list.length ? 'Not linked to a lead, or unread.' : 'Nothing waiting.' })),
      list.length
        ? h('ul', { class: 'mini-list' }, list.map(c => h('li', { class: 'mini-row' },
          h('span', { class: 'avatar', 'aria-hidden': 'true' }, (c.name || '#').slice(0, 1)),
          h('div', { class: 'mini-text' }, h('span', { class: 'label truncate', text: c.name || c.phone }), h('span', { class: 'meta truncate', text: c.preview })),
          button({ label: c.leadId ? 'Open' : 'Make a lead', size: 'sm', href: 'chats.html?chat=' + c.id }))))
        : h('p', { class: 'secondary', text: 'Every chat is linked and read.' }),
      h('a', { class: 'panel-foot band-link', href: 'chats.html' }, 'All chats', icon('chevron-right'))));
}

function aiPanel() {
  return h('section', { class: 'span-3', 'aria-labelledby': 'ai-title' },
    h('div', { class: 'panel' },
      h('div', null, h('h2', { class: 'display-m', id: 'ai-title', text: 'The AI agent' }),
        h('div', { class: 'ai-tag' }, tag('Paused', { tone: 'late', iconName: 'alert' }))),
      h('p', { text: AI_NOTICES[1].body.replace('New chats are waiting. ', 'New chats are waiting. ') }),
      h('p', { class: 'secondary', text: AI_NOTICES[0].body }),
      details('Technical details', AI_NOTICES[0].raw),
      h('p', { class: 'meta panel-foot', text: 'Reads new chats every 4 hours. Suggestions are used automatically after 3 hours.' })));
}

/* --------------------------------------------------------------- states */

if (state === 'loading') {
  main.append(h('div', { class: 'grid' }, h('section', { class: 'span-8' }, skeletonRows(6)), h('section', { class: 'span-4' }, skeletonRows(7))));
} else if (state === 'error') {
  main.append(banner({
    tone: 'error', title: "We couldn't load your brief",
    body: 'Check your connection, then try again. Nothing was changed.',
    actions: [button({ label: 'Try again', variant: 'secondary', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })]
  }));
} else {
  main.append(h('div', { class: 'grid' }, worklist(), figures()), tape(),
    h('div', { class: 'band grid grid-stretch' }, pipeline(), chatsWaiting(), aiPanel()),
    h('p', { class: 'page-end', text: "That's everything for today. Updated 2:41 pm." }));
}

wireLeadLinks(main);
openFromUrl();
