/* Loaded in <head>, not deferred, so the saved theme is on the page before the
   first paint and a dark-mode user never sees a light flash. The toggle itself
   lives in the shell. */
(function () {
  var theme = 'light';
  try { if (localStorage.getItem('stitch-theme') === 'dark') theme = 'dark'; } catch (e) { /* storage blocked */ }
  document.documentElement.setAttribute('data-theme', theme);
})();
