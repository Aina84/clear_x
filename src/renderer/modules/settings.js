function loadSettings() {
  var settings = JSON.parse(localStorage.getItem('clearX_settings') || '{}');
  var inputDelayCol = document.getElementById('setting-delay-col');
  var textareaRules = document.getElementById('setting-rules');
  if (!inputDelayCol || !textareaRules) return;

  inputDelayCol.value = settings.delayCol || 'Délai';

  if (settings.config) {
    textareaRules.value = JSON.stringify(settings.config, null, 2);
  } else if (settings.rules) {
    textareaRules.value = JSON.stringify(settings.rules, null, 2);
  } else {
    var defaultConfig = {
      categories: {
        VD: 'Production',
        SF: 'Production',
        Doc: 'Production',
        GC: 'Production',
        Projet: 'Production',
        'Réunion': 'Reunion'
      }
    };
    textareaRules.value = JSON.stringify(defaultConfig, null, 2);
  }
}

function saveSettings() {
  try {
    var textareaRules = document.getElementById('setting-rules');
    var inputDelayCol = document.getElementById('setting-delay-col');
    if (!textareaRules || !inputDelayCol) return;

    var rulesStr = textareaRules.value.trim();
    var parsed = rulesStr ? JSON.parse(rulesStr) : null;
    var settings = {
      delayCol: inputDelayCol.value.trim(),
    };
    if (Array.isArray(parsed)) {
      parsed = convertArrayRulesToObject(parsed, null);
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      settings.config = parsed;
    }
    localStorage.setItem('clearX_settings', JSON.stringify(settings));
    setStatus('Paramètres enregistrés');
    showMain();
  } catch (err) {
    alert('Erreur dans le format JSON des règles : ' + err.message);
  }
}

function showSettings() {
  var processSection = document.getElementById('process-section');
  var settingsSection = document.getElementById('settings-section');
  if (processSection) processSection.classList.remove('visible');
  if (settingsSection) settingsSection.classList.add('visible');
}

function showMain() {
  var settingsSection = document.getElementById('settings-section');
  var processSection = document.getElementById('process-section');
  if (settingsSection) settingsSection.classList.remove('visible');
  if (processSection) processSection.classList.add('visible');
}

(function() {
  var btnSettings = document.getElementById('btn-settings');
  var btnBackMain = document.getElementById('btn-back-main');
  var btnSaveSettings = document.getElementById('btn-save-settings');

  if (btnSettings) btnSettings.addEventListener('click', showSettings);
  if (btnBackMain) btnBackMain.addEventListener('click', showMain);
  if (btnSaveSettings) btnSaveSettings.addEventListener('click', saveSettings);
})();
