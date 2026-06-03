const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
let data, dataFile, output, sheet;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--data') data = args[++i];
  if (args[i] === '--data-file') dataFile = args[++i];
  if (args[i] === '--output') output = args[++i];
  if (args[i] === '--sheet') sheet = args[++i];
}

if ((!data && !dataFile) || !output) {
  console.error('Usage: node generate-excel.js --data <JSON> | --data-file <path.json> --output <path.xlsx> [--sheet <name>]');
  process.exit(1);
}

// 默认通用联系人列（未自定义表头时使用）
const DEFAULT_COLUMNS = [
  { header: '国家', field: 'country', width: 10 },
  { header: '名称', field: 'company', width: 25 },
  { header: '网站', field: 'website', width: 35 },
  { header: '地址', field: 'address', width: 30 },
  { header: '关键联系人名字', field: 'contactName', width: 18 },
  { header: '关键联系人职位', field: 'contactTitle', width: 18 },
  { header: '关键联系人电话', field: 'contactPhone', width: 20 },
  { header: '关键联系人邮箱', field: 'contactEmail', width: 28 },
  { header: '背景情况', field: 'background', width: 40 },
];

const raw = dataFile ? fs.readFileSync(path.resolve(dataFile), 'utf-8') : data;
const parsed = JSON.parse(raw);

// 两种输入：数组 → 默认列；{ columns, rows } → 自定义表头
const rows = Array.isArray(parsed) ? parsed : (parsed.rows || []);
const columns = (!Array.isArray(parsed) && Array.isArray(parsed.columns) && parsed.columns.length)
  ? parsed.columns
  : DEFAULT_COLUMNS;

async function generate() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet || '联系人');

  const headerRow = ws.addRow(columns.map(c => c.header));
  headerRow.font = { bold: true };
  headerRow.alignment = { horizontal: 'center' };

  ws.columns = columns.map(c => ({ width: c.width || 20 }));

  for (const item of rows) {
    ws.addRow(columns.map(c => item[c.field] || '待补充'));
  }

  await wb.xlsx.writeFile(path.resolve(output));
  console.log(`Excel generated: ${path.resolve(output)}`);
}

generate().catch(e => { console.error(e); process.exit(1); });
