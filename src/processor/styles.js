var COLOR = {
  HEADER_BG: 'FF1E3A5F',
  HEADER_FG: 'FFFFFFFF',
  ROW_ERROR:  'FFFFD9D9',
  ROW_ALT:    'FFF2F6FC',
};

function applyStyles(sheet, colCount) {
  var headerRow = sheet.getRow(1);
  for (var c = 1; c <= colCount; c++) {
    var cell = headerRow.getCell(c);
    cell.font = { bold: true, color: { argb: COLOR.HEADER_FG }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.HEADER_BG } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
  }
  headerRow.height = 28;

  sheet.eachRow(function(row) {
    for (var c = 1; c <= colCount; c++) {
      var cell = row.getCell(c);
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FFCCCCCC' } },
        left:   { style: 'thin', color: { argb: 'FFCCCCCC' } },
        bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } },
        right:  { style: 'thin', color: { argb: 'FFCCCCCC' } },
      };
    }
  });
}

function colorRow(row, colCount, color) {
  for (var c = 1; c <= colCount; c++) {
    row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
  }
}

module.exports = { COLOR: COLOR, applyStyles: applyStyles, colorRow: colorRow };
