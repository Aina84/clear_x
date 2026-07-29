var { ipcMain, dialog, shell } = require('electron');
var fs = require('fs-extra');
var path = require('path');
var windowControls = require('./window-controls');
var getCurrentLang = windowControls.getCurrentLang;
var i18n = require('../../renderer/i18n');
var t = i18n.t;

function setupFileHandlers() {
  ipcMain.handle('open-file-dialog', async function() {
    var result = await dialog.showOpenDialog({
      title: t('dialog.open.title', getCurrentLang()),
      filters: [{ name: 'Excel', extensions: ['xlsx', 'xls'] }],
      properties: ['openFile', 'multiSelections'],
    });
    if (result.canceled || !result.filePaths.length) return { canceled: true };
    var files = await Promise.all(result.filePaths.map(async function(fp) {
      var buffer = await fs.readFile(fp);
      return { name: path.basename(fp), buffer: buffer.buffer, filePath: fp };
    }));
    return { canceled: false, files: files };
  });

  ipcMain.handle('save-file', async function(event, sourcePath, errorSourcePath) {
    var ext = path.extname(sourcePath).toLowerCase();
    var isZip = ext === '.zip';
    var result = await dialog.showSaveDialog({
      title: isZip ? 'Enregistrer le lot' : t('dialog.save.title', getCurrentLang()),
      defaultPath: path.basename(sourcePath),
      filters: isZip
        ? [{ name: 'Archive ZIP', extensions: ['zip'] }]
        : [{ name: 'Excel', extensions: ['xlsx'] }],
    });

    if (result.canceled || !result.filePath) return { canceled: true };

    await fs.copy(sourcePath, result.filePath);
    var savedErrorsPath = null;
    if (errorSourcePath && await fs.pathExists(errorSourcePath)) {
      savedErrorsPath = result.filePath.replace(/\.xlsx$/, '_errors.txt');
      await fs.copy(errorSourcePath, savedErrorsPath);
    }
    return { canceled: false, filePath: result.filePath, errorsPath: savedErrorsPath };
  });

  ipcMain.handle('open-file', async function(event, filePath) {
    await shell.openPath(filePath);
    return { success: true };
  });

  ipcMain.handle('get-file-data', async function(event, filePath) {
    try {
      var cleanedPath = filePath.startsWith('file://') ? decodeURIComponent(filePath.substring(7)) : filePath;
      if (cleanedPath.startsWith('//')) cleanedPath = cleanedPath.substring(1);

      if (!await fs.pathExists(cleanedPath)) {
        throw new Error(t('error.file.notFound', getCurrentLang(), { path: cleanedPath }));
      }

      var buffer = await fs.readFile(cleanedPath);
      var name = path.basename(cleanedPath);
      return { success: true, name: name, buffer: buffer.buffer };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
}

module.exports = { setupFileHandlers: setupFileHandlers };
