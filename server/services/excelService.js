const XLSX = require('xlsx');

/**
 * Compiles a JSON array of data and streams it as an Excel (.xlsx) file download
 */
const exportToExcel = (res, data, sheetName = 'Report', filename = 'hms_report') => {
  try {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}_${Date.now()}.xlsx`);
    res.send(buffer);
  } catch (error) {
    console.error(`Excel Export Error: ${error.message}`);
    res.status(500).json({ success: false, message: 'Failed to generate Excel sheet' });
  }
};

/**
 * Compiles a JSON array of data and streams it as a comma-separated values (.csv) file download
 */
const exportToCSV = (res, data, filename = 'hms_report') => {
  try {
    const ws = XLSX.utils.json_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(ws);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}_${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    console.error(`CSV Export Error: ${error.message}`);
    res.status(500).json({ success: false, message: 'Failed to generate CSV file' });
  }
};

module.exports = {
  exportToExcel,
  exportToCSV,
};
