/* Sign in. A brand panel and a small form. Same single-factor email and
   password as the live app: no sign-up, no social sign-in. */
import { h, icon, svgEl, param } from '../dom.js';
import { button, setLoading, field, input, banner, stitch } from '../ui.js';

const state = param('state', 'normal');
document.title = 'Sign in | Stitch';

/* A thread that has not yet been pulled through the needle. Pure decoration. */
const art = svgEl('svg', { class: 'login-art', viewBox: '0 0 560 220', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'aria-hidden': 'true' },
  svgEl('path', { d: 'M-10 170 C 90 170, 110 60, 220 60 S 360 150, 470 110', 'stroke-dasharray': '6 9' }),
  svgEl('path', { d: 'M470 110 L 548 84' }),
  svgEl('ellipse', { cx: '539', cy: '87', rx: '3', ry: '6', transform: 'rotate(-20 539 87)' }));

const emailId = 'login-email', passId = 'login-pass';
const error = h('div', { class: 'login-error', hidden: state !== 'error' });
const emailErr = { v: null }, passErr = { v: null };
const fields = h('div', { class: 'login-fields' });
const email = input({ id: emailId, type: 'email', autocomplete: 'username', inputmode: 'email', name: 'email', disabled: state === 'loading', invalid: state === 'error' });
const pass = input({ id: passId, type: 'password', autocomplete: 'current-password', name: 'password', disabled: state === 'loading', invalid: state === 'error' });
const eyeBtn = h('button', { type: 'button', class: 'show-pass', 'aria-controls': passId, 'aria-pressed': 'false', 'aria-label': 'Show password', onClick: () => {
  const on = pass.type === 'password'; pass.type = on ? 'text' : 'password';
  eyeBtn.setAttribute('aria-pressed', String(on)); eyeBtn.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
  eyeBtn.replaceChildren(icon(on ? 'eye-off' : 'eye'));
} }, icon('eye'));

const submit = button({ label: 'Sign in', variant: 'primary', full: true, type: 'submit' });
if (state === 'loading') setLoading(submit, true, 'Signing in');
if (state === 'error') error.append(banner({ tone: 'error', title: "That email and password don't match", body: 'Check them and try again, or ask your admin to reset your password.' }));

function drawFields() {
  fields.replaceChildren(
    field({ label: 'Email address', id: emailId, control: email, error: emailErr.v }),
    field({ label: 'Password', id: passId, control: h('div', { class: 'pass-wrap' }, pass, eyeBtn), error: passErr.v }));
}
drawFields();

const form = h('form', { class: 'login-form', novalidate: true, onSubmit: e => {
  e.preventDefault();
  emailErr.v = email.value.trim() ? null : 'Enter your email address.';
  passErr.v = pass.value ? null : 'Enter your password.';
  if (emailErr.v || passErr.v) {
    const ev = email.value, pv = pass.value;
    drawFields();
    document.getElementById(emailId).value = ev; document.getElementById(passId).value = pv;
    const first = emailErr.v ? emailId : passId; document.getElementById(first).focus();
    return;
  }
  setLoading(submit, true, 'Signing in');
  setTimeout(() => { location.href = 'index.html'; }, 900);
} }, error, fields, submit,
  h('p', { class: 'meta login-help', text: 'Trouble signing in? Ask your admin to reset your password.' }));

document.getElementById('app').replaceChildren(
  h('div', { class: 'login' },
    h('section', { class: 'login-brand', 'aria-label': 'Stitch' },
      h('img', { class: 'login-logo', src: 'assets/logo.png', alt: 'Stitch', width: '695', height: '211' }),
      h('p', { class: 'display login-line', text: 'Every enquiry, cut to measure.' }),
      art),
    h('main', { class: 'login-panel', id: 'main' },
      h('div', { class: 'login-card' },
        h('h1', { class: 'display-l', text: 'Welcome back' }),
        h('p', { class: 'secondary', text: 'Sign in to see what needs you today.' }),
        form))));
