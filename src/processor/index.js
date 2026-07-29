var ej = require('exceljs');
var fs = require('fs-extra');
var i18n = require('../renderer/i18n');
var t = i18n.t;
var configModule = require('./config');
var durationModule = require('./duration');
var stylesModule = require('./styles');
var validationModule = require('./validation');

var buildConfig = configModule.buildConfig;
var yieldToEventLoop = durationModule.yieldToEventLoop;
var parseDuration = durationModule.parseDuration;
var formatDuration = durationModule.formatDuration;
var applyStyles = stylesModule.applyStyles;
var colorRow = stylesModule.colorRow;
var COLOR = stylesModule.COLOR;
var extractIntervenants = validationModule.toSheetName;
var toSheetName = validationModule.toSheetName;
var validate = validationModule.validate;

function extractIntervenantsList(sheet, colIdx) {
  var map = new Map();
  sheet.eachRow(function(row, rowNumber) {
    if (rowNumber === 1) return;
    var val = row.getCell(colIdx).value;
    if (val !== null && val !== undefined) {
      var key = toSheetName(val);
      if (key !== 'Sheet' && !map.has(key)) map.set(key, map.size);
    }
  });
  return Array.from(map.keys());
}

async function processExcel(inputPath, outputPath, settings) {
  if (!settings) settings = {};
  var lang = settings.lang || 'fr';
  var config = buildConfig(settings);

  var wb1 = new ej.Workbook();
  await wb1.xlsx.readFile(inputPath);
  await yieldToEventLoop();

  var src = wb1.worksheets[0];
  if (!src) throw new Error(t('validation.noSheet', lang));

  var headerValues = [];
  src.getRow(1).eachCell({ includeEmpty: true }, function(cell, colNum) {
    headerValues[colNum] = cell.value;
  });
  var lastDataCol = headerValues.length - 1;

  var delayColName = settings.delayCol || t('validation.delayCol.default', lang);
  var delayColIdx = -1;
  for (var i = 1; i < headerValues.length; i++) {
    if (String(headerValues[i] || '').trim() === 'Délai H') {
      delayColIdx = i;
      break;
    }
  }
  if (delayColIdx === -1) {
    for (var i = 1; i < headerValues.length; i++) {
      var val = String(headerValues[i] || '').trim();
      if (val === delayColName || val === 'Délai' || val === 'Durée') {
        delayColIdx = i;
        break;
      }
    }
  }
  if (delayColIdx === -1) delayColIdx = 16;

  var sourceRows = [];
  src.eachRow(function(row, rowNumber) {
    if (rowNumber === 1) return;
    var interv = row.getCell(config.columns.intervenant).value;
    if (interv === null || interv === undefined) return;
    var name = toSheetName(interv);
    if (name === 'Sheet') return;
    var vals = [];
    row.eachCell({ includeEmpty: true }, function(cell, colNum) {
      vals[colNum] = cell.value;
    });
    sourceRows.push({ intervenant: name, values: vals, rowNumber: rowNumber });
  });

  await yieldToEventLoop();

  var intervenants = extractIntervenantsList(src, config.columns.intervenant);
  if (intervenants.length === 0) throw new Error(t('validation.noIntervenant', lang));

  var wb2 = new ej.Workbook();
  wb2.creator = 'ClearX';
  wb2.created = new Date();

  var finalColCount = Math.max(headerValues.length - 1, 16);

  var totalRows  = 0;
  var invalidRows = 0;
  var allErrors = [];

  for (var idx = 0; idx < intervenants.length; idx++) {
    var intervenant = intervenants[idx];
    var sheet = wb2.addWorksheet(intervenant);

    for (var c = 1; c <= finalColCount; c++) {
      sheet.getColumn(c).width = 22;
    }

    var hRow = sheet.addRow(headerValues.slice(1));

    var dataRows = sourceRows.filter(function(r) { return r.intervenant === intervenant; });
    var totalDelayMinutes = 0;

    var catTotals = {};
    for (var s = 0; s < config.summaries.length; s++) {
      for (var cc = 0; cc < config.summaries[s].cats.length; cc++) {
        catTotals[config.summaries[s].cats[cc]] = 0;
      }
    }
    catTotals['Non catégorisé'] = 0;

    for (var rd = 0; rd < dataRows.length; rd++) {
      var srcData = dataRows[rd];
      var cleanValues = srcData.values.slice(1).map(function(v, ci) {
        var colNum = ci + 1;
        if (v && typeof v === 'object' && 'result' in v) v = v.result;
        if (v instanceof Date && v.getFullYear() <= 1900) {
          var h = String(v.getUTCHours()).padStart(2, '0');
          var m = String(v.getUTCMinutes()).padStart(2, '0');
          var s = String(v.getUTCSeconds()).padStart(2, '0');
          return h + ':' + m + ':' + s;
        }
        if (colNum === delayColIdx && typeof v === 'number') {
          return Math.round(v * 100) / 100;
        }
        return v;
      });
      var newRow = sheet.addRow(cleanValues);
      totalRows++;

      var errs = validate(newRow, config, lang);

      if (errs.length > 0) {
        invalidRows++;
        colorRow(newRow, finalColCount, COLOR.ROW_ERROR);
        allErrors.push({
          intervenant: intervenant,
          row: srcData.rowNumber,
          errors: errs.slice()
        });
      }

      var rawDelay = srcData.values[delayColIdx];
      var delayVal = rawDelay && typeof rawDelay === 'object' && 'result' in rawDelay ? rawDelay.result : rawDelay;
      var mins = parseDuration(delayVal);
      totalDelayMinutes += mins;

      var rawCat = srcData.values[config.columns.categorie];
      var cat = String(rawCat || '').trim();
      var mapped = config.categories[cat];
      if (mapped && catTotals.hasOwnProperty(mapped)) {
        catTotals[mapped] += mins;
      } else {
        catTotals['Non catégorisé'] += mins;
      }

      newRow.commit();
    }

    sheet.addRow([]);

    for (var si = 0; si < config.summaries.length; si++) {
      var item = config.summaries[si];
      var total = 0;
      for (var sci = 0; sci < item.cats.length; sci++) {
        total += catTotals[item.cats[sci]] || 0;
      }

      var sumRow = sheet.addRow([]);
      var labelCol = delayColIdx - 1 > 0 ? delayColIdx - 1 : 1;
      sumRow.getCell(labelCol).value = item.label;
      sumRow.getCell(labelCol).font = { bold: true };
      sumRow.getCell(labelCol).alignment = { horizontal: 'right' };

      var valCell = sumRow.getCell(delayColIdx);
      valCell.value = formatDuration(total);
      valCell.font = { bold: true };

      sumRow.getCell(delayColIdx + 1).value = item.state;

      colorRow(sumRow, finalColCount, COLOR.ROW_ALT);
    }

    var totalRow = sheet.addRow([]);
    var labelCell = totalRow.getCell(delayColIdx - 1 > 0 ? delayColIdx - 1 : 1);
    labelCell.value = 'TOTAL GÉNÉRAL :';
    labelCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    labelCell.alignment = { horizontal: 'right' };

    var valueCell = totalRow.getCell(delayColIdx);
    valueCell.value = formatDuration(totalDelayMinutes);
    valueCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };

    colorRow(totalRow, finalColCount, COLOR.HEADER_BG);

    applyStyles(sheet, finalColCount);

    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    await yieldToEventLoop();
  }

  await wb2.xlsx.writeFile(outputPath);

  var errorFilePath = null;
  if (allErrors.length > 0) {
    errorFilePath = outputPath.replace(/\.xlsx$/, '_errors.txt');
    var lines = allErrors.map(function(e) {
      var header = '[' + e.intervenant + '] Ligne ' + e.row + ' :';
      var errs = e.errors.map(function(err) { return '  - ' + err; }).join('\n');
      return header + '\n' + errs;
    });
    await fs.writeFile(errorFilePath, lines.join('\n\n'), 'utf8');
  }

  return {
    success: true,
    outputPath: outputPath,
    errorFilePath: errorFilePath,
    stats: {
      intervenants:     intervenants.length,
      intervenantsList: intervenants,
      total:   totalRows,
      valid:   totalRows - invalidRows,
      invalid: invalidRows,
    },
  };
}

module.exports = { processExcel: processExcel };
