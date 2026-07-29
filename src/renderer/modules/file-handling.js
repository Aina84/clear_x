var selectedFiles = [];
var pendingBuffers = null;

async function handleFilesSelected(files) {
  if (!files || files.length === 0) return;

  try {
    outputFilePath = null;
    var btnProcess = document.getElementById('btn-process');
    if (btnProcess) btnProcess.disabled = true;

    selectedFiles = files;

    var fileName = document.getElementById('file-name');
    var fileSize = document.getElementById('file-size');

    if (files.length === 1) {
      var name = getDisplayName(files[0].file);
      var size = files[0].file.size;
      fileName.textContent = name;
      fileSize.textContent = size > 0 ? formatBytes(size) : '';
    } else {
      fileName.textContent = files.length + ' fichiers sélectionnés';
      fileSize.textContent = '';
    }

    showSection(document.getElementById('file-info'));
    hideModal();
    hideSection(document.getElementById('error-section'));
    hideSection(document.getElementById('progress-section'));

    if (btnProcess) btnProcess.disabled = false;
    setStatus(files.length === 1
      ? __('status.fileReady', { name: getDisplayName(files[0].file) })
      : files.length + ' fichiers prêts');
  } catch (err) {
    console.error('Erreur lors de la sélection des fichiers:', err);
    showError('Impossible de lire les informations du fichier.');
  }
}

async function openNativeDialog() {
  var result = await window.clearX.openFileDialog();
  if (result.canceled) return;
  var files = result.files.map(function(f) {
    var blob = new Blob([f.buffer]);
    var file = new File([blob], f.name);
    return { file: file, buffer: f.buffer };
  });
  handleFilesSelected(files);
  pendingBuffers = files.map(function(f) { return f.buffer; });
}

(function() {
  var dropZone = document.getElementById('drop-zone');
  var fileInput = document.getElementById('file-input');
  var btnBrowse = document.getElementById('btn-browse');
  var btnClearFile = document.getElementById('btn-clear-file');

  if (!dropZone) return;

  btnBrowse.addEventListener('click', function(e) {
    e.stopPropagation();
    openNativeDialog();
  });

  fileInput.addEventListener('change', async function() {
    pendingBuffers = null;
    var fileList = fileInput.files;
    if (!fileList.length) return;
    var files = [];
    for (var i = 0; i < fileList.length; i++) {
      files.push({ file: fileList[i], buffer: null });
    }
    handleFilesSelected(files);
    fileInput.value = '';
  });

  dropZone.addEventListener('click', function(e) {
    if (e.target === btnBrowse || e.target === btnClearFile) return;
    openNativeDialog();
  });

  dropZone.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });

  btnClearFile.addEventListener('click', function(e) {
    e.stopPropagation();
    resetAll();
  });

  document.addEventListener('dragover', function(e) { e.preventDefault(); });
  document.addEventListener('drop', function(e) { e.preventDefault(); });

  var dragCounter = 0;

  dropZone.addEventListener('dragenter', function(e) {
    e.preventDefault();
    e.stopPropagation();
    dragCounter++;
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragover', function(e) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (!dropZone.classList.contains('drag-over')) {
      dropZone.classList.add('drag-over');
    }
  });

  dropZone.addEventListener('dragleave', function(e) {
    e.preventDefault();
    e.stopPropagation();
    dragCounter--;
    if (dragCounter <= 0) {
      dragCounter = 0;
      dropZone.classList.remove('drag-over');
    }
  });

  dropZone.addEventListener('drop', async function(e) {
    e.preventDefault();
    e.stopPropagation();
    dragCounter = 0;
    dropZone.classList.remove('drag-over');

    var droppedFiles = [];

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      for (var i = 0; i < e.dataTransfer.files.length; i++) {
        droppedFiles.push({ file: e.dataTransfer.files[i], buffer: null });
      }
    } else if (e.dataTransfer.items) {
      for (var i = 0; i < e.dataTransfer.items.length; i++) {
        if (e.dataTransfer.items[i].kind === 'file') {
          var f = e.dataTransfer.items[i].getAsFile();
          if (f) droppedFiles.push({ file: f, buffer: null });
        }
      }
    }

    if (droppedFiles.length === 0) {
      var uriList = e.dataTransfer.getData('text/uri-list');
      if (uriList) {
        setStatus('Lecture du fichier…');
        var uris = uriList.split('\n').filter(function(line) { return line.trim() && !line.startsWith('#'); });
        for (var i = 0; i < uris.length; i++) {
          try {
            var result = await window.clearX.getFileData(uris[i].trim());
            if (result.success) {
              var blob = new Blob([result.buffer]);
              var fakeFile = new File([blob], result.name);
              droppedFiles.push({ file: fakeFile, buffer: result.buffer });
            }
          } catch (e) {}
        }
      }
    }

    if (droppedFiles.length > 0) {
      handleFilesSelected(droppedFiles);
    } else {
      showError('Aucun fichier valide n\'a été détecté.');
    }
  });
})();
