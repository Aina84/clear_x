const ej = require('exceljs');
async function inspect() {
  const wb = new ej.Workbook();
  await wb.xlsx.readFile('Données_Test_Logiciel.xlsx');
  const sheet = wb.getWorksheet(1);
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 5) return;
    console.log(`--- Row ${rowNumber} ---`);
    for (let i = 1; i <= 15; i++) {
      const cell = row.getCell(i);
      console.log(`Col ${i}: val=${cell.value}, type=${typeof cell.value}`);
    }
  });
}
inspect().catch(console.error);
