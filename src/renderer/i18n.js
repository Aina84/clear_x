var DEFAULT_LANG = 'fr';

var LOCALES = {};

function loadLocales() {
  if (typeof window !== 'undefined') {
    LOCALES.fr = window.LOCALE_FR || {};
    LOCALES.en = window.LOCALE_EN || {};
    LOCALES.mg = window.LOCALE_MG || {};
  } else if (typeof require === 'function') {
    try {
      LOCALES.fr = require('./locales/fr');
      LOCALES.en = require('./locales/en');
      LOCALES.mg = require('./locales/mg');
    } catch (e) {
      LOCALES.fr = LOCALES.en = LOCALES.mg = {};
    }
  }
}

loadLocales();

function t(key, lang, params) {
  var l = lang || DEFAULT_LANG;
  var dict = LOCALES[l];
  var str = dict ? dict[key] : undefined;
  if (!str) {
    str = LOCALES[DEFAULT_LANG] ? LOCALES[DEFAULT_LANG][key] : undefined;
  }
  if (!str) return key;
  if (params) {
    for (var k in params) {
      if (params.hasOwnProperty(k)) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), params[k]);
      }
    }
  }
  return str;
}

function translateDOM(lang) {
  var l = lang || DEFAULT_LANG;
  document.querySelectorAll('[data-i18n]').forEach(function(el) {
    var key = el.dataset.i18n;
    var text = t(key, l);
    if (text) el.textContent = text;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function(el) {
    var key = el.dataset.i18nPlaceholder;
    var text = t(key, l);
    if (text !== undefined) el.placeholder = text;
  });
  document.querySelectorAll('[data-i18n-html]').forEach(function(el) {
    var key = el.dataset.i18nHtml;
    var text = t(key, l);
    if (text) el.innerHTML = text;
  });
  document.querySelectorAll('[data-i18n-title]').forEach(function(el) {
    var key = el.dataset.i18nTitle;
    var text = t(key, l);
    if (text !== undefined) el.title = text;
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(function(el) {
    var key = el.dataset.i18nAriaLabel;
    var text = t(key, l);
    if (text !== undefined) el.setAttribute('aria-label', text);
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { t: t, translateDOM: translateDOM, DEFAULT_LANG: DEFAULT_LANG };
}
if (typeof window !== 'undefined') {
  window.i18n = { t: t, translateDOM: translateDOM, DEFAULT_LANG: DEFAULT_LANG };
}
