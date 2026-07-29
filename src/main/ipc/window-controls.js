var { ipcMain, BrowserWindow } = require('electron');

var currentLang = 'fr';

function setupWindowControls() {
  ipcMain.on('set-lang', function(event, lang) {
    currentLang = lang;
  });

  ipcMain.on('window-minimize', function(event) {
    var win = BrowserWindow.fromWebContents(event.sender);
    if (win) win.minimize();
  });

  ipcMain.on('window-maximize', function(event) {
    var win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
      if (win.isMaximized()) win.unmaximize();
      else win.maximize();
    }
  });

  ipcMain.on('window-close', function(event) {
    var win = BrowserWindow.fromWebContents(event.sender);
    if (win) win.close();
  });
}

function getCurrentLang() {
  return currentLang;
}

module.exports = { setupWindowControls: setupWindowControls, getCurrentLang: getCurrentLang };
