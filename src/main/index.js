require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

var { app, BrowserWindow } = require('electron');
var { createWindow } = require('./window');
var { setupAllHandlers } = require('./ipc/index');

app.commandLine.appendSwitch('disable-features', 'WaylandFractionalScaleV1');

app.whenReady().then(function() {
  setupAllHandlers();
  createWindow();

  app.on('activate', function() {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function() {
  if (process.platform !== 'darwin') app.quit();
});
