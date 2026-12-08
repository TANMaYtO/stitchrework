/* Live feed: the pipeline drawn as buttons on a thread. The thread is solid
   until the step where a message is lost, so the loss is found by looking,
   not by comparing five numbers. */
import { h, icon, svgEl, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { FUNNEL, NUMBERS, LIVE_EVENTS, hourlyVolume } from '../data.js';
import { button, chips, tag, thread, pageHeader, emptyState, skeletonRows, banner, groupHeader, toast } from '../ui.js';

const { main, state } = mountShell({ current: 'live', title: 'Live feed' });
const num = n => Number(n).toLocaleString('en-IN');
const lost = FUNNEL.total - FUNNEL.stored;
const ago = n => 'Listening, updated ' + n + 's ago';

const stale = state === 'error';
const badge = h('p', { class: 'live-badge', dataset: { tone: stale ? 'warn' : 'ok' } }, h('span', { class: 'live-dot', 'aria-hidden': 'true' }), h('span', { id: 'live-text' }, stale ? 'Reconnecting' : ago(3)));
const header = pageHeader({ title: 'Live feed', sub: 'Every WhatsApp message PayPerWA sends to Stitch, and what happens to it.' });
header.append(badge);
main.append(header);

if (!stale) {
  let s = 3; const t = document.getElementById('live-text');
  setInterval(() => { s = s >= 59 ? 1 : s + 1; t.textContent = ago(s); }, 1000);
}

/* A sewing button: a disc with four holes. */
function sewingButton(tone) {
  return svgEl('svg', { class: 'sew', viewBox: '0 0 40 40', 'aria-hidden': 'true', dataset: { tone } },
    svgEl('circle', { cx: '20', cy: '20', r: '17', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }),
    svgEl('circle', { cx: '20', cy: '20', r: '11', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', opacity: '0.6' }),
    [[15, 15], [25, 15], [15, 25], [25, 25]].map(([x, y]) => svgEl('circle', { cx: x, cy: y, r: '1.8', fill: 'currentColor' })));
}

function funnel() {
  const steps = [
    { name: 'Webhook called', n: FUNNEL.webhook, note: 'PayPerWA to Stitch' },
    { name: 'Signature checked', n: FUNNEL.signature, note: 'Only genuine calls are kept' },
    { name: 'Matched to a brand', n: FUNNEL.matched, note: "By the brand number's channel" },
    { name: 'Stored in the chat', n: FUNNEL.stored, note: num(FUNNEL.stored) + ' messages', loss: lost },
    { name: 'AI reads the chat', link: 'chats.html', linkLabel: 'Chats', note: 'Suggestions for the lead' }
  ];
  return h('section', { class: 'funnel', 'aria-labelledby': 'fn-title' },
    h('h2', { class: 'sr-only', id: 'fn-title', text: 'Message pipeline' }),
    h('ol', { class: 'funnel-track' }, steps.map((st, i) => h('li', { class: 'fstep', dataset: { loss: String(Boolean(st.loss)), after: String(i > 3) } },
      sewingButton(st.loss ? 'warn' : 'ok'),
      h('div', { class: 'fstep-body' },
        h('span', { class: 'label', text: st.name }),
        st.link ? h('a', { class: 'numeral-xl fstep-n fstep-link', href: st.link, text: st.linkLabel }) : h('span', { class: 'numeral-xl fstep-n', text: num(st.n) }),
        h('span', { class: 'meta', text: st.note }),
        st.loss ? tag(st.loss + ' lost here', { tone: 'due', iconName: 'arrow-down' }) : null)))));
}

/* Messages per hour: plain inline SVG columns, generated, not hand-placed. */
function hourly() {
  const { values, lostAt } = hourlyVolume();
  const max = Math.max(...values), W = 480, H = 140, pad = 22, bw = (W - pad) / values.length;
  const peak = values.indexOf(max);
  const svg = svgEl('svg', { class: 'hourly', viewBox: '0 0 ' + W + ' ' + (H + 22), role: 'img',
    'aria-label': 'Messages per hour over the last 24 hours. Busiest hour had ' + max + ' messages. One message was lost in hour ' + (lostAt + 1) + '.' });
  values.forEach((v, i) => {
    const bh = Math.max(2, (v / max) * H);
    svg.append(svgEl('rect', { x: pad + i * bw + 2, y: H - bh, width: bw - 4, height: bh, rx: 2, class: 'bar', 'data-lost': String(i === lostAt) }));
  });
  svg.append(svgEl('line', { x1: pad, y1: H, x2: W, y2: H, class: 'axis' }));
  [0, 6, 12, 18, 23].forEach(i => svg.append(svgEl('text', { x: pad + i * bw + bw / 2, y: H + 16, class: 'axis-label', 'font-size': '11', 'text-anchor': 'middle' }, i === 23 ? 'now' : (24 - i) + 'h ago')));
  svg.append(svgEl('text', { x: 0, y: 10, class: 'axis-label', 'font-size': '11' }, String(max)));
  return h('section', { class: 'span-8', 'aria-labelledby': 'hr-title' },
    h('div', { class: 'band-head' }, h('h2', { class: 'display-m', id: 'hr-title', text: 'Messages per hour' }), h('p', { class: 'meta', text: 'The last 24 hours. The tinted column is where a message was lost.' })),
    h('div', { class: 'chart-box' }, svg));
}

function numbers() {
  return h('section', { class: 'span-4', 'aria-labelledby': 'nm-title' },
    h('div', { class: 'band-head' }, h('h2', { class: 'display-m', id: 'nm-title', text: 'Brand numbers' })),
    h('ul', { class: 'figures' }, NUMBERS.map(n => h('li', { class: 'number-row' },
      h('div', { class: 'stack' }, h('span', { class: 'label tabular', text: n.number }), h('span', { class: 'meta', text: n.name })),
      n.status === 'live' ? tag('Live messages on', { tone: 'ok', iconName: 'check' }) : tag('Not connected', { tone: 'plain' })))),
    h('a', { class: 'band-link number-link', href: 'settings.html?tab=brands' }, 'Manage numbers', icon('chevron-right')));
}

/* The event ledger */
let dir = 'all', status = 'any'; const openRows = new Set();
const statusTag = s => s === 'chat' ? tag('In a chat', { tone: 'ok', iconName: 'check' }) : s === 'waiting' ? tag('Waiting', { tone: 'due', iconName: 'clock' }) : tag('Not stored', { tone: 'late', iconName: 'alert' });
const feed = h('div', { class: 'feed' });
function drawFeed() {
  clear(feed);
  const list = LIVE_EVENTS.filter(e => (dir === 'all' || (dir === 'received' ? e.dir === 'in' : e.dir === 'out')) && (status === 'any' || e.status === status));
  if (!list.length) { feed.append(emptyState({ kind: 'filtered', title: 'Nothing matches these filters', body: 'Try Any status, or switch between received and sent.' })); return; }
  feed.append(h('div', { class: 'feed-cols', 'aria-hidden': 'true' }, ['From', 'Message', 'Arrived', 'Status', ''].map(t => h('span', { text: t }))),
    h('div', { class: 'ledger' }, list.map((e, i) => {
      const id = 'fe-' + i;
      const trail = h('div', { class: 'feed-trail', id, hidden: !openRows.has(id) },
        thread({ steps: ['Webhook', 'Signature', 'Brand', 'Stored', 'Read'], current: e.status === 'failed' ? 3 : e.status === 'waiting' ? 4 : 4, label: 'Delivery trail' }),
        e.status === 'failed' ? h('div', { class: 'stack' }, h('p', { class: 'label', text: 'Stopped at: stored in the chat' }), h('p', { class: 'secondary', text: "We couldn't store this voice note, so it is not in the chat. The customer's other messages are unaffected." }), button({ label: 'Retry storing', size: 'sm', iconName: 'refresh', onClick: () => toast('Stored. It is now in the chat.') })) : h('p', { class: 'secondary', text: e.status === 'waiting' ? 'Stored. Waiting for the AI to read this chat.' : 'Stored in the chat and read by the AI.' }));
      const head = h('button', { type: 'button', class: 'feed-head', 'aria-expanded': String(openRows.has(id)), 'aria-controls': id, onClick: () => { const o = head.getAttribute('aria-expanded') !== 'true'; head.setAttribute('aria-expanded', String(o)); trail.hidden = !o; o ? openRows.add(id) : openRows.delete(id); } },
        h('span', { class: 'feed-from' }, h('span', { class: 'label tabular', text: e.phone }), h('span', { class: 'meta', text: e.count + ' messages' })),
        h('span', { class: 'feed-msg' }, icon(e.dir === 'in' ? 'arrow-down' : 'arrow-up'), h('span', { class: 'truncate', text: (e.dir === 'out' ? 'You: ' : '') + e.text })),
        h('span', { class: 'meta tabular', text: e.ago }), statusTag(e.status), icon('chevron-down'));
      return h('article', { class: 'feed-row' }, head, trail);
    })),
    h('p', { class: 'page-end', text: "That's the latest 100 of " + num(FUNNEL.total) + '. Older messages stay on their chat.' }));
}

/* ---------------------------------------------------------------- states */
if (state === 'loading') {
  main.append(skeletonRows(2), h('div', { class: 'band' }, skeletonRows(6, { cols: 2 })));
} else if (state === 'empty') {
  main.append(emptyState({ kind: 'first', title: 'No messages yet', body: 'Messages appear here the moment PayPerWA sends them. If you expected some, check that the webhook address is set in PayPerWA.', actions: [button({ label: 'See brand numbers', href: 'settings.html?tab=brands' })] }));
} else {
  if (stale) main.append(banner({ tone: 'warn', iconName: 'wifi', title: 'Live updates paused', body: "We'll reconnect on our own. The figures below are from a moment ago.", actions: [button({ label: 'Reconnect now', size: 'sm', iconName: 'refresh', onClick: () => location.assign('live.html') })] }));
  main.append(funnel(), h('div', { class: 'band grid grid-stretch' }, hourly(), numbers()));
  drawFeed();
  main.append(h('section', { class: 'band', 'aria-labelledby': 'ev-title' },
    h('div', { class: 'band-head' }, h('h2', { class: 'display-m', id: 'ev-title', text: 'Every message' })),
    h('div', { class: 'toolbar' },
      chips({ label: 'Direction', value: dir, onChange: v => { dir = v; drawFeed(); }, items: [{ id: 'all', label: 'All' }, { id: 'received', label: 'Received' }, { id: 'sent', label: 'Sent' }] }),
      chips({ label: 'Status', value: status, onChange: v => { status = v; drawFeed(); }, items: [{ id: 'any', label: 'Any status' }, { id: 'chat', label: 'In a chat' }, { id: 'waiting', label: 'Waiting' }, { id: 'failed', label: 'Not stored' }] }),
      h('div', { class: 'toolbar-end tertiary meta', text: 'Showing the latest 100 of ' + num(FUNNEL.total) })),
    feed));
}
