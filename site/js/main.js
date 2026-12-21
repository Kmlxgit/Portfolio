/* Theme toggle + scroll reveal. No dependencies. */
(function () {
  var root = document.documentElement;
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function effectiveTheme() {
    return root.dataset.theme || (darkQuery.matches ? 'dark' : 'light');
  }

  function syncToggleLabel(btn) {
    var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    btn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
  }

  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    syncToggleLabel(toggle);
    toggle.addEventListener('click', function () {
      var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try {
        localStorage.setItem('theme', next);
      } catch (e) {}
      syncToggleLabel(toggle);
    });
    darkQuery.addEventListener('change', function () {
      syncToggleLabel(toggle);
    });
  }
})();
