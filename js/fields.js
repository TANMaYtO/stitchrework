/* Builds the right control for a schema field. Used by the record, Gaps and
   Add lead so a field looks and behaves the same everywhere. */
import { FIELD, OPTIONS } from './data.js';
import { input, textarea, listbox, nextId } from './ui.js';

const INCHES = new Set(['armhole', 'bust', 'hip', 'shoulder', 'waist', 'height', 'blouse_length', 'sleeve_length']);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const isInches = key => INCHES.has(key);

/** What a committed value looks like once saved. */
export function prettyValue(key, v) {
  const f = FIELD[key];
  if (f && f.type === 'Date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-').map(Number);
    return d + ' ' + MONTHS[m - 1] + ' ' + y;
  }
  if (f && f.type === 'Amount') return '₹' + v;
  if (isInches(key)) return v + ' in';
  return v;
}

/**
 * fieldControl('country', { onCommit: v => ... })
 * onCommit only fires for a non-empty value: on change, on blur, or on Enter.
 */
export function fieldControl(key, { id, value = '', onCommit, size } = {}) {
  const f = FIELD[key];
  id = id || nextId('fc');
  // Enter fires our keydown handler and then the browser's own change event for the same
  // value. Committing only when the value differs from the last commit makes it once.
  let last = null;
  const commit = v => {
    if (v === '' || v === null || v === undefined || v === last) return;
    last = v;
    onCommit && onCommit(v);
  };
  const enter = e => { if (e.key === 'Enter') { e.preventDefault(); commit(e.target.value.trim()); } };
  const sm = size === 'sm' ? ' input-sm' : '';

  if (f.type === 'Dropdown' || f.type === 'Yes or no') {
    return listbox({ id, label: f.label, options: OPTIONS[key] || ['Yes', 'No'], value: value || null, size: size || 'md', onChange: commit });
  }
  if (f.type === 'Date') {
    const el = input({ id, type: 'date', value, onChange: e => commit(e.target.value) });
    if (sm) el.classList.add('input-sm');
    return el;
  }
  if (f.type === 'Long text') return textarea({ id, value });
  const suffix = f.type === 'Amount' ? 'INR' : isInches(key) ? 'in' : null;
  const wrap = input({
    id, value, suffix, inputmode: f.type === 'Amount' || f.type === 'Number' ? 'decimal' : f.type === 'Phone' ? 'tel' : 'text',
    onChange: e => commit(e.target.value.trim()), onKeyDown: enter
  });
  const el = wrap.tagName === 'INPUT' ? wrap : wrap.querySelector('input');
  if (sm) el.classList.add('input-sm');
  return wrap;
}
