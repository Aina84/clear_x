var { BrowserWindow } = require('electron');
var path = require('path');

function formatTimestamp() {
  var d = new Date();
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  var h = String(d.getHours()).padStart(2, '0');
  var min = String(d.getMinutes()).padStart(2, '0');
  var s = String(d.getSeconds()).padStart(2, '0');
  return y + '-' + m + '-' + day + '_' + h + min + s;
}

function createWindow() {
  var win = new BrowserWindow({
    width: 1000,
    height: 680,
    minWidth: 780,
    minHeight: 540,
    frame: false,
    icon: path.join(__dirname, '..', '..', 'assets', 'clearX_logo.png'),
    backgroundColor: '#0d1117',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  win.webContents.on('did-finish-load', function() {
    win.webContents.send('window-ready');
  });

  return win;
}

module.exports = { createWindow: createWindow, formatTimestamp: formatTimestamp };
