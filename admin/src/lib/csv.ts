export const parseCsv = (input: string): string[][] => {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field.trim() === '') {
      field = '';
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }

  return rows.map(r => r.map(cell => cell.trim()));
};

export interface CsvRecord {
  line: number;
  cells: Record<string, string>;
}

const isBlank = (row: string[]) => row.every(cell => cell === '');

const escapeCell = (value: string) => (/[",\r\n]/.test(value) || /^\s|\s$/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const toCsv = (rows: string[][]) => rows.map(r => r.map(escapeCell).join(',')).join('\r\n') + '\r\n';

export const downloadCsv = (filename: string, rows: string[][]) => {
  const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const csvRecords = (input: string) => {
  const rows = parseCsv(input);
  const start = rows.findIndex(row => !isBlank(row));
  const header = start === -1 ? [] : rows[start];
  const keys = header.map(h => h.replace(/[\s_-]/g, '').toLowerCase());
  const records: CsvRecord[] = [];
  rows.forEach((row, index) => {
    if (index <= start || isBlank(row)) return;
    records.push({ line: index + 1, cells: Object.fromEntries(keys.map((key, i) => [key, row[i] ?? ''])) });
  });
  return { headers: header, keys, records };
};
