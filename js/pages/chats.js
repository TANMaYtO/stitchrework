/* Chats: the AI's two automatic behaviours are numbers with countdowns, not
   captions. Upload lives in a dialog instead of taking half the page. */
import { h, icon, clear, param } from '../dom.js';
import { mountShell } from '../shell.js';
import { CHATS, CHAT, TRANSCRIPTS, LEAD, SUGGESTIONS, FIELD, NUMBERS, LEADS, STAGES, AI_NOTICES, displayName } from '../data.js';
import { button, setLoading, chips, tag, thread, field, input, listbox, nextId, pageHeader, emptyState, skeletonRows, banner, details, openDialog, confirmDialog, toast } from '../ui.js';
import { wireLeadLinks, openFromUrl } from '../record.js';

const { main, state } = mountShell({ current: 'chats', title: 'Chats' });
const chats = state === 'empty' ? [] : CHATS.map(c => ({ ...c }));
let filter = 'all', query = '', current = param('chat') || (window.innerWidth >= 960 ? 'c1' : null);
const dismissed = new Set(), used = new Set();

main.append(pageHeader({ title: 'Chats', sub: 'Every WhatsApp conversation, and what the AI made of it.' }));

/* ------------------------------------------------------------ status strip */

function strip() {
  const waiting = state === 'empty' ? 0 : 4;
  const paused = state !== 'empty';
  const readBtn = button({ label: 'Read all unread now', variant: 'primary', size: 'sm', iconName: 'refresh', onClick: () => {
    setLoading(readBtn, true, 'Reading chats');
    setTimeout(() => { setLoading(readBtn, false); paused ? toast("The AI agent is paused, so nothing was read. See notifications for why.", 'error') : toast('Read 3 chats. 2 suggestions are waiting.'); }, 1100);
  } });
  const acceptBtn = button({ label: 'Use all ' + waiting + ' suggestions', size: 'sm', disabled: waiting === 0, onClick: e => confirmDialog({
    title: 'Use all ' + waiting + ' suggestions?', opener: e.currentTarget,
    body: [h('p', { text: 'They will fill 4 details on 3 leads. You can undo each one from the lead’s history.' })],
    confirmLabel: 'Use all ' + waiting + ' suggestions', onConfirm: () => toast(waiting + ' suggestions used')
  }) });
  /* One quiet row: the state, what is waiting, the actions. The long explanation is one click
     away, so the working panes below start higher. */
  const waitingNote = waiting ? waiting + ' suggestions are waiting. They are used automatically in 2h 10m.' : 'No suggestions are waiting.';
  const why = paused
    ? h('details', { class: 'details ai-why' }, h('summary', null, 'Why it paused'),
      h('p', { class: 'secondary', text: AI_NOTICES[1].body + ' ' + AI_NOTICES[0].body }),
      h('pre', { class: 'details-raw', text: AI_NOTICES[0].raw }))
    : null;
  return h('section', { class: 'ai-strip', 'aria-label': 'AI status', dataset: { tone: paused ? 'warn' : 'ok' } },
    h('div', { class: 'ai-strip-text' },
      h('p', { class: 'ai-strip-line' },
        h('span', { class: 'label ai-strip-state' }, icon(paused ? 'alert' : 'check'), paused ? 'The AI agent is paused' : 'The AI agent is running'),
        h('span', { class: 'meta', text: paused ? waitingNote : 'It reads new chats every 4 hours. Next read in 1h 12m. ' + waitingNote })),
      why),
    h('div', { class: 'ai-strip-actions' }, readBtn, acceptBtn, button({ label: 'Upload an export', size: 'sm', variant: 'ghost', iconName: 'upload', onClick: e => openUpload(e.currentTarget) })));
}

/* ----------------------------------------------------------- upload dialog */

function openUpload(opener) {
  const numberId = nextId('un'), phoneId = nextId('up'), nameId = nextId('uname'), fileId = nextId('uf');
  const num = listbox({ id: numberId, label: 'Brand WhatsApp number', options: NUMBERS.map(n => ({ value: n.number, label: 'Drzyaa, ' + n.number })), value: NUMBERS[0].number });
  const fileInput = h('input', { type: 'file', id: fileId, class: 'sr-only', accept: '.txt,.zip' });
  const fileName = h('span', { class: 'drop-name', text: 'No file chosen' });
  const fileErr = h('div', { 'aria-live': 'polite' });
  const phone = input({ id: phoneId, placeholder: '+91 98111 15326', inputmode: 'tel' });
  const name = input({ id: nameId, autocomplete: 'off' });
  let file = null, dlg;
  const check = () => {
    clear(fileErr);
    if (!file) return 'Choose the chat export first. It is a .txt or .zip file from WhatsApp.';
    if (!/\.(txt|zip)$/i.test(file.name)) return "That file type isn't supported. Export the chat from WhatsApp as a .txt or .zip file.";
    if (file.size > 10 * 1024 * 1024) return 'That file is over 10 MB. Export the chat without media and try again.';
    return null;
  };
  const showErr = msg => { clear(fileErr); if (msg) fileErr.append(h('p', { class: 'field-error' }, icon('alert'), msg)); };
  fileInput.addEventListener('change', () => { file = fileInput.files[0] || null; fileName.textContent = file ? file.name : 'No file chosen'; showErr(file ? check() : null); });
  const drop = h('label', { class: 'drop', for: fileId }, icon('upload'), h('span', null, h('span', { class: 'label', text: 'Choose a file' }), h('span', { class: 'meta', text: ' or drop it here' })), fileName);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.dataset.over = 'true'; }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); delete drop.dataset.over; if (ev === 'drop' && e.dataTransfer.files[0]) { file = e.dataTransfer.files[0]; fileName.textContent = file.name; showErr(check()); } }));
  const go = button({ label: 'Upload chat', variant: 'primary', onClick: () => {
    const err = check(); if (err) { showErr(err); drop.focus && fileInput.focus(); return; }
    setLoading(go, true, 'Uploading');
    setTimeout(() => { dlg.close(); toast('Chat uploaded. The AI is reading it now.'); }, 1100);
  } });
  dlg = openDialog({
    title: 'Upload a WhatsApp export', opener,
    body: [
      field({ label: 'Which number was the chat on?', id: numberId, control: num }),
      h('div', { class: 'field' }, h('span', { class: 'field-label', text: 'Chat file' }), fileInput, drop, fileErr),
      h('div', { class: 'form-grid' }, field({ label: 'Customer phone', id: phoneId, control: phone, hint: 'Only if it is not in the file name.' }), field({ label: 'Customer name', id: nameId, status: 'optional', control: name }))
    ],
    actions: [button({ label: 'Cancel', onClick: () => dlg.close() }), go]
  });
}

/* ------------------------------------------------------------------- list */

const listEl = h('ul', { class: 'chat-list', 'aria-label': 'Chats' });
const countLine = h('p', { class: 'meta chat-count', 'aria-live': 'polite' });

function visible() {
  return chats.filter(c => {
    if (filter === 'unlinked' && c.leadId) return false;
    if (filter === 'linked' && !c.leadId) return false;
    if (filter === 'unread' && !c.unread) return false;
    const q = query.trim().toLowerCase();
    return !q || ((c.name || '') + ' ' + c.phone + ' ' + c.preview).toLowerCase().includes(q);
  });
}

function drawList() {
  clear(listEl);
  const list = visible();
  countLine.textContent = list.length + (list.length === 1 ? ' chat' : ' chats');
  if (!list.length) { listEl.append(h('li', { class: 'chat-none secondary', text: query ? 'No chat matches "' + query + '".' : 'No chats match this filter.' })); return; }
  list.forEach(c => listEl.append(h('li', null, h('a', {
    class: 'chat-item', href: 'chats.html?chat=' + c.id, 'aria-current': c.id === current ? 'true' : 'false',
    onClick: e => { e.preventDefault(); select(c.id); }
  },
    h('span', { class: 'avatar avatar-lg', 'aria-hidden': 'true' }, (c.name || '#').slice(0, 1)),
    h('span', { class: 'chat-text' },
      h('span', { class: 'chat-top' }, h('span', { class: 'label truncate', text: c.name || c.phone }), h('span', { class: 'meta nowrap', text: c.ago })),
      h('span', { class: 'meta truncate', text: c.preview }),
      h('span', { class: 'chat-tags' }, c.leadId ? tag(c.leadId, { tone: 'ok' }) : tag('Not linked', { tone: 'due' }), c.unread ? h('span', { class: 'unread', 'aria-label': c.unread + ' unread' }, c.unread) : null))))));
}

/* ------------------------------------------------------ thread & fill panel */

const threadEl = h('section', { class: 'chat-thread', 'aria-label': 'Conversation' });
const fillEl = h('aside', { class: 'chat-fill', 'aria-label': 'Fill from this chat' });
const layout = h('div', { class: 'chat-layout', dataset: { pane: current ? 'chat' : 'list' } });

function bubble(text, quotes) {
  const hit = quotes.find(q => text.includes(q));
  if (!hit) return [text];
  const i = text.indexOf(hit);
  return [text.slice(0, i), h('mark', { class: 'evidence-mark', text: hit }), text.slice(i + hit.length)];
}

function drawThread() {
  clear(threadEl);
  const c = CHAT[current];
  if (!c) { threadEl.append(emptyState({ kind: 'first', title: 'Pick a chat', body: 'Choose a conversation to read it and turn it into a lead.' })); return; }
  const lead = c.leadId ? LEAD[c.leadId] : null;
  const quotes = lead && SUGGESTIONS[lead.id] ? SUGGESTIONS[lead.id].items.map(i => i.quote) : [];
  const msgs = TRANSCRIPTS[c.id] || [{ d: 'Today' }, { from: 'in', t: c.preview, at: c.ago }, { from: 'out', t: 'Thank you for writing in. We will get back to you shortly.', at: c.ago }];
  threadEl.append(
    h('header', { class: 'thread-head' },
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm thread-back', onClick: () => { layout.dataset.pane = 'list'; } }, icon('chevron-left'), 'All chats'),
      h('div', { class: 'thread-who' }, h('h2', { class: 'display-m', text: c.name || c.phone }), h('p', { class: 'meta', text: (c.name ? c.phone + ' · ' : '') + c.count + ' messages' })),
      lead ? tag(lead.id, { tone: 'ok', iconName: 'link' }) : tag('Not linked', { tone: 'due' })),
    h('div', { class: 'thread-body', tabindex: '0', 'aria-label': 'Messages' }, msgs.map(m => m.d
      ? h('p', { class: 'day-sep', text: m.d })
      : h('div', { class: 'msg', dataset: { from: m.from } }, h('p', { class: 'msg-text' }, bubble(m.t, quotes)), h('span', { class: 'meta', text: m.at })))));
  const tb = threadEl.querySelector('.thread-body'); tb.scrollTop = tb.scrollHeight;
}

function drawFill() {
  clear(fillEl);
  const c = CHAT[current]; if (!c) return;
  const lead = c.leadId ? LEAD[c.leadId] : null;
  fillEl.append(h('h2', { class: 'display-m', text: 'Fill from this chat' }));
  if (lead) {
    fillEl.append(
      h('div', { class: 'fill-card' }, h('p', { class: 'label', text: displayName(lead) }), h('p', { class: 'meta' }, h('span', { class: 'mono', text: lead.id }), ' · ' + STAGES[lead.stage]), thread({ steps: STAGES, current: lead.stage, compact: true }),
        h('a', { href: 'leads.html?lead=' + lead.id, dataset: { lead: lead.id }, text: 'Open the lead' })));
    const sug = SUGGESTIONS[lead.id];
    if (sug) {
      fillEl.append(h('p', { class: 'meta', text: 'Read ' + sug.read + '. ' + sug.found + ' found.' }));
      sug.items.forEach(it => {
        const f = FIELD[it.field];
        if (used.has(lead.id + it.field)) { fillEl.append(h('div', { class: 'suggestion suggestion-used' }, icon('check'), h('span', { class: 'label', text: f.label }), h('span', { class: 'fill-value', text: it.value }))); return; }
        if (dismissed.has(lead.id + it.field)) return;
        fillEl.append(h('article', { class: 'suggestion' },
          h('div', { class: 'suggestion-top' }, h('span', { class: 'meta', text: f.label }), h('span', { class: 'suggestion-value', text: it.value })),
          h('blockquote', { class: 'quote suggestion-quote', text: '“' + it.quote + '”' }),
          h('div', { class: 'suggestion-actions' },
            button({ label: 'Use this', variant: 'primary', size: 'sm', onClick: () => { used.add(lead.id + it.field); toast(f.label + ' filled on ' + lead.id); drawFill(); } }),
            button({ label: 'Ignore', variant: 'ghost', size: 'sm', onClick: () => { dismissed.add(lead.id + it.field); drawFill(); } }))));
      });
    } else fillEl.append(h('p', { class: 'secondary', text: 'Nothing to review. The AI found no missing details in this chat.' }));
    return;
  }
  const pick = listbox({ id: 'attach-lead', label: 'Add to an existing lead', options: LEADS.slice(0, 12).map(l => ({ value: l.id, label: displayName(l) + ' (' + l.id + ')' })), value: null, placeholder: 'Pick a lead' });
  const readBtn = button({ label: 'Read chat', size: 'sm', onClick: () => { setLoading(readBtn, true, 'Reading'); setTimeout(() => { setLoading(readBtn, false); toast('Read ' + c.count + ' messages. No details found yet.'); }, 1000); } });
  fillEl.append(
    h('p', { class: 'secondary', text: 'This chat is not linked to a lead yet. Start one from it, or add it to a lead that already exists.' }),
    button({ label: 'Start a new lead', variant: 'primary', iconName: 'plus', href: 'lead-new.html', full: true }),
    h('p', { class: 'meta fill-or', text: 'or' }),
    field({ label: 'Add to an existing lead', id: 'attach-lead', control: pick }),
    h('div', { class: 'row' }, readBtn, h('span', { class: 'meta', text: 'Owner: Admin' })));
}

function select(id) { current = id; layout.dataset.pane = 'chat'; drawList(); drawThread(); drawFill(); const u = new URL(location.href); u.searchParams.set('chat', id); history.replaceState(null, '', u); }

/* ------------------------------------------------------------------ draw */

if (state === 'loading') {
  main.append(strip(), h('div', { class: 'chat-layout', 'data-pane': 'list' }, h('div', { class: 'chat-listcol' }, skeletonRows(7)), h('div', { class: 'chat-thread' }, skeletonRows(5)), h('div', { class: 'chat-fill' })));
} else if (state === 'error') {
  main.append(banner({ tone: 'error', title: "We couldn't load your chats", body: 'Check your connection, then try again. Your conversations are safe.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] }));
} else if (!chats.length) {
  main.append(strip(), emptyState({ kind: 'first', title: 'No chats yet', body: 'Conversations appear as customers message your brand numbers. You can also upload a WhatsApp export to start one.', actions: [button({ label: 'Upload an export', variant: 'primary', iconName: 'upload', onClick: e => openUpload(e.currentTarget) })] }));
} else {
  const find = h('div', { class: 'find' }, icon('search'), h('label', { class: 'sr-only', for: 'chat-find', text: 'Find a chat' }), h('input', { class: 'find-input', id: 'chat-find', type: 'search', placeholder: 'Find a chat', autocomplete: 'off', onInput: e => { query = e.target.value; drawList(); } }));
  const listcol = h('div', { class: 'chat-listcol' },
    h('div', { class: 'chat-filters' }, find, chips({ label: 'Filter chats', value: filter, onChange: v => { filter = v; drawList(); }, items: [{ id: 'all', label: 'All' }, { id: 'unlinked', label: 'Not linked' }, { id: 'linked', label: 'Linked' }, { id: 'unread', label: 'Unread' }] })),
    countLine, listEl);
  layout.append(listcol, threadEl, fillEl);
  main.append(strip(), layout);
  drawList(); drawThread(); drawFill();
}

wireLeadLinks(main);
openFromUrl();
