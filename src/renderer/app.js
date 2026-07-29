function __(key, params) {
  var lang = localStorage.getItem('clearX_lang') || 'fr';
  return window.i18n.t(key, lang, params);
}

function setLanguage(lang) {
  localStorage.setItem('clearX_lang', lang);
  var langBtns = document.querySelectorAll('.lang-btn');
  langBtns.forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
  window.i18n.translateDOM(lang);
  if (window.clearX && window.clearX.setLang) window.clearX.setLang(lang);
  setStatus(__('status.ready'));
  renderHistory();
}

function resetAll() {
  selectedFiles  = [];
  pendingBuffers = null;
  outputFilePath = null;
  errorFilePath  = null;
  lastStats      = null;

  hideSection(document.getElementById('file-info'));
  hideSection(document.getElementById('error-section'));
  hideModal();
  hideSection(document.getElementById('progress-section'));

  var fileName = document.getElementById('file-name');
  var fileSize = document.getElementById('file-size');
  var btnProcess = document.getElementById('btn-process');
  var progressFill = document.getElementById('progress-fill');

  if (fileName) fileName.textContent = '\u2014';
  if (fileSize) fileSize.textContent = '';
  if (btnProcess) btnProcess.disabled = true;
  if (progressFill) progressFill.style.width = '0%';
  setStatus(__('status.ready'));
}

(function() {
  var langBtns = document.querySelectorAll('.lang-btn');
  var initLang = localStorage.getItem('clearX_lang') || 'fr';
  langBtns.forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.lang === initLang);
  });

  window.i18n.translateDOM(initLang);
  if (window.clearX && window.clearX.setLang) window.clearX.setLang(initLang);

  langBtns.forEach(function(btn) {
    btn.addEventListener('click', function() { setLanguage(btn.dataset.lang); });
  });

  loadSettings();
  renderHistory();
})();
