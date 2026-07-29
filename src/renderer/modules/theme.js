function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('clearX_theme', theme);
  var btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '\uD83C\uDF19' : '\u2600\uFE0F';
    btn.title = theme === 'dark' ? 'Mode clair' : 'Mode sombre';
  }
}

(function() {
  var savedTheme = localStorage.getItem('clearX_theme') || 'dark';
  setTheme(savedTheme);

  var themeBtn = document.getElementById('btn-theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function() {
      var current = document.documentElement.getAttribute('data-theme') || 'dark';
      setTheme(current === 'dark' ? 'light' : 'dark');
    });
  }
})();
