var outputFilePath = null;
var errorFilePath  = null;
var lastStats      = null;

function showError(msg) {
  var errorMessage = document.getElementById('error-message');
  var errorSection = document.getElementById('error-section');
  if (errorMessage) errorMessage.textContent = msg;
  if (errorSection) showSection(errorSection);
  hideSection(document.getElementById('progress-section'));
  hideModal();
  var btnProcess = document.getElementById('btn-process');
  if (btnProcess) btnProcess.disabled = false;
  setStatus('Échec du traitement');
}

async function processFileEntry(entry, index, total, settings, cumulativeStats, batchOutputs) {
  var progressText = document.getElementById('progress-text');
  var progressFill = document.getElementById('progress-fill');
  if (progressText) progressText.textContent = '[' + index + '/' + total + '] ' + getDisplayName(entry.file);
  if (progressFill) progressFill.classList.add('indeterminate');

  var arrayBuffer;
  if (entry.buffer) {
    arrayBuffer = entry.buffer;
  } else {
    arrayBuffer = await readFileAsArrayBuffer(entry.file);
  }

  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error(getDisplayName(entry.file) + ' : Le fichier n\'a pas pu être lu (taille 0 après lecture).');
  }

  var result = await window.clearX.processFile(getDisplayName(entry.file), arrayBuffer, settings);
  if (!result.success) {
    throw new Error(getDisplayName(entry.file) + ' : ' + (result.error || 'Erreur inconnue lors du traitement.'));
  }

  var baseName = getDisplayName(entry.file).replace(/\.xlsx$/, '') + '_clearX.xlsx';
  batchOutputs.push({ name: baseName, path: result.outputPath });
  if (result.errorFilePath) {
    batchOutputs.push({ name: baseName.replace(/\.xlsx$/, '_errors.txt'), path: result.errorFilePath });
  }

  cumulativeStats.total += result.stats.total;
  cumulativeStats.valid += result.stats.valid;
  cumulativeStats.invalid += result.stats.invalid;
  cumulativeStats.intervenants += result.stats.intervenants;
  if (result.stats.intervenantsList) {
    cumulativeStats.intervenantsList = (cumulativeStats.intervenantsList || []).concat(result.stats.intervenantsList);
  }
  if (result.stats.invalid > 0) cumulativeStats.hasErrors = true;
}

function displayResults(stats) {
  lastStats = stats;
  animateValue(document.getElementById('stat-total'), stats.total);
  animateValue(document.getElementById('stat-valid'), stats.valid);
  animateValue(document.getElementById('stat-invalid'), stats.invalid);
  animateValue(document.getElementById('stat-intervenants'), stats.intervenants);

  var intervenantsList = document.getElementById('intervenants-list');
  if (intervenantsList) {
    intervenantsList.innerHTML = '';
    (stats.intervenantsList || []).forEach(function(name) {
      var chip = document.createElement('span');
      chip.className = 'intervenant-chip';
      chip.textContent = name;
      intervenantsList.appendChild(chip);
    });
  }

  showModal();

  var errors = stats.invalid === 0 ? 'Aucune erreur' : stats.invalid + ' erreur(s)';
  setStatus('Terminé · ' + stats.total + ' lignes · ' + stats.intervenants + ' onglet(s) · ' + errors);
}

(function() {
  var btnProcess = document.getElementById('btn-process');
  var btnSave = document.getElementById('btn-save');
  var btnOpen = document.getElementById('btn-open');
  var btnReset = document.getElementById('btn-reset');
  var btnCloseModal = document.getElementById('btn-close-modal');
  var modalOverlay = document.getElementById('modal-overlay');

  if (btnCloseModal) btnCloseModal.addEventListener('click', hideModal);
  if (modalOverlay) modalOverlay.addEventListener('click', function(e) {
    if (e.target === modalOverlay) hideModal();
  });

  if (btnProcess) {
    btnProcess.addEventListener('click', async function() {
      if (!selectedFiles.length) return;

      btnProcess.disabled = true;
      hideSection(document.getElementById('error-section'));
      hideModal();

      showSection(document.getElementById('progress-section'));
      var progressFill = document.getElementById('progress-fill');
      var progressText = document.getElementById('progress-text');
      if (progressFill) {
        progressFill.classList.remove('indeterminate');
        progressFill.style.width = '0%';
      }
      if (progressText) progressText.textContent = 'Lecture du fichier…';
      setStatus('Traitement en cours…');

      try {
        var settings = JSON.parse(localStorage.getItem('clearX_settings') || '{}');
        settings.lang = localStorage.getItem('clearX_lang') || 'fr';

        var activeTemplateId = getActiveTemplateId();
        var modeLabel = 'Paramètres personnalisés';
        if (activeTemplateId !== '__default__') {
          var templates = loadTemplates();
          var tmpl = templates.find(function(t) { return t.id === activeTemplateId; });
          if (tmpl) {
            settings.delayCol = tmpl.delayCol || settings.delayCol;
            if (tmpl.rules && Object.keys(tmpl.rules).length > 0) {
              settings.config = tmpl.rules;
            }
            modeLabel = 'Modèle: ' + tmpl.name;
          }
        } else if (!settings.config) {
          modeLabel = 'Paramètres par défaut';
        }
        setStatus('Traitement en cours… — ' + modeLabel);

        var cumulativeStats = { total: 0, valid: 0, invalid: 0, intervenants: 0, intervenantsList: [], hasErrors: false };
        var batchOutputs = [];

        for (var i = 0; i < selectedFiles.length; i++) {
          var entry = selectedFiles[i];
          await processFileEntry(entry, i + 1, selectedFiles.length, settings, cumulativeStats, batchOutputs);
        }

        pendingBuffers = null;

        if (selectedFiles.length > 1) {
          if (progressText) progressText.textContent = 'Création du ZIP…';
          var zipResult = await window.clearX.createBatchZip(batchOutputs);
          if (!zipResult.success) throw new Error(zipResult.error || 'Erreur création ZIP');
          outputFilePath = zipResult.zipPath;
          errorFilePath = null;
        } else {
          var last = batchOutputs[0];
          outputFilePath = last ? last.path : null;
          errorFilePath = batchOutputs[1] ? batchOutputs[1].path : null;
        }

        if (progressFill) {
          progressFill.classList.remove('indeterminate');
          progressFill.style.width = '100%';
        }
        if (progressText) progressText.textContent = 'Traitement terminé ✔';

        await delay(400);
        hideSection(document.getElementById('progress-section'));
        if (progressFill) progressFill.style.width = '0%';

        displayResults(cumulativeStats);
        lastStats = cumulativeStats;

      } catch (err) {
        showError(err.message);
      } finally {
        btnProcess.disabled = false;
      }
    });
  }

  if (btnSave) {
    btnSave.addEventListener('click', async function() {
      if (!outputFilePath) return;
      btnSave.disabled = true;
      btnSave.innerHTML = '⏳ Enregistrement…';

      var result = await window.clearX.saveFile(outputFilePath, errorFilePath);

      btnSave.disabled = false;
      btnSave.innerHTML = 'Enregistrer le fichier';

      if (!result.canceled) {
        setStatus('Fichier enregistré : ' + result.filePath);
        addHistoryEntry(result.filePath, result.errorsPath, selectedFiles.length > 1 ? 'Batch ' + selectedFiles.length + ' fichiers' : (selectedFiles[0] ? selectedFiles[0].file.name : 'fichier'), lastStats);
      }
    });
  }

  if (btnOpen) {
    btnOpen.addEventListener('click', async function() {
      if (!outputFilePath) return;
      await window.clearX.openFile(outputFilePath);
      setStatus('Fichier ouvert dans l\'application par défaut');
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', function() {
      hideModal();
      resetAll();
    });
  }

  var titlebarControls = {
    close: document.getElementById('btn-close'),
    minimize: document.getElementById('btn-minimize'),
    maximize: document.getElementById('btn-maximize'),
  };
  if (titlebarControls.close) titlebarControls.close.addEventListener('click', function() { window.clearX.close(); });
  if (titlebarControls.minimize) titlebarControls.minimize.addEventListener('click', function() { window.clearX.minimize(); });
  if (titlebarControls.maximize) titlebarControls.maximize.addEventListener('click', function() { window.clearX.maximize(); });
})();
