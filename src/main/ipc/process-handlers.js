var { ipcMain } = require('electron');
var fs = require('fs-extra');
var path = require('path');
var os = require('os');
var ej = require('exceljs');
var { ZipArchive } = require('archiver');
var { processExcel } = require('../../processor/index');
var windowModule = require('../window');
var formatTimestamp = windowModule.formatTimestamp;

function setupProcessHandlers() {
  ipcMain.handle('process-excel', async function(event, fileName, arrayBuffer, settings) {
    var tmpDir = os.tmpdir();
    var ts = formatTimestamp();
    var baseName = path.basename(fileName, path.extname(fileName)) || 'fichier';
    var inputTmp   = path.join(tmpDir, 'clearx_in_' + ts + '.xlsx');
    var outputPath = path.join(tmpDir, baseName + '_clearX_' + ts + '.xlsx');

    try {
      await fs.writeFile(inputTmp, Buffer.from(arrayBuffer));
      var result = await processExcel(inputTmp, outputPath, settings);
      return result;
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      await fs.remove(inputTmp).catch(function() {});
    }
  });

  ipcMain.handle('create-batch-zip', async function(event, entries) {
    var tmpDir = os.tmpdir();
    var ts = formatTimestamp();
    var zipPath = path.join(tmpDir, 'clearX_batch_' + ts + '.zip');

    return new Promise(function(resolve, reject) {
      var output = fs.createWriteStream(zipPath);
      var archive = new ZipArchive({ zlib: { level: 9 } });

      output.on('close', function() { resolve({ success: true, zipPath: zipPath }); });
      archive.on('error', function(err) { resolve({ success: false, error: err.message }); });

      archive.pipe(output);

      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (entry.path) {
          try {
            if (fs.existsSync(entry.path)) {
              archive.file(entry.path, { name: entry.name });
            }
          } catch (e) {}
        }
      }

      archive.finalize();
    });
  });

  ipcMain.handle('generate-template', async function(event, columns) {
    var tmpDir = os.tmpdir();
    var ts = formatTimestamp();
    var tmpPath = path.join(tmpDir, 'clearX_template_' + ts + '.xlsx');

    try {
      var wb = new ej.Workbook();
      var ws = wb.addWorksheet('Modèle');
      var headerRow = ws.getRow(1);
      columns.forEach(function(col, i) {
        var cell = headerRow.getCell(i + 1);
        cell.value = col.label;
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        ws.getColumn(i + 1).width = 20;
      });
      headerRow.height = 28;
      ws.views = [{ state: 'frozen', ySplit: 1 }];
      await wb.xlsx.writeFile(tmpPath);
      return { success: true, path: tmpPath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
}

module.exports = { setupProcessHandlers: setupProcessHandlers };
