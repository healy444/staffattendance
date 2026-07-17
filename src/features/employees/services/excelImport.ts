import type { ParsedEmployeeRow } from '../../../types/employee';

type EmployeeImportField = 'idNumber' | 'name' | 'position' | 'buBranch';

const headerAliases: Record<EmployeeImportField, string[]> = {
  idNumber: ['id number', 'employee id', 'employee number', 'id no', 'id no.', 'employee no', 'employee no.'],
  name: ['name', 'full name', 'employee name'],
  position: ['position', 'job title', 'designation'],
  buBranch: ['bu branch', 'branch', 'business unit', 'bu/branch', 'bu', 'office'],
};

function normalizeHeader(value: unknown) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeCell(value: unknown) {
  if (value == null) return '';
  if (typeof value === 'object' && 'text' in value) {
    return String((value as { text?: unknown }).text ?? '').trim();
  }
  if (typeof value === 'object' && 'result' in value) {
    return String((value as { result?: unknown }).result ?? '').trim();
  }
  return String(value).trim();
}

function mapHeaders(headers: unknown[]) {
  const normalized = headers.map(normalizeHeader);
  const mapping = new Map<EmployeeImportField, number>();

  for (const [field, aliases] of Object.entries(headerAliases) as [EmployeeImportField, string[]][]) {
    const index = normalized.findIndex((header) => aliases.includes(header));
    if (index >= 0) {
      mapping.set(field, index + 1);
    }
  }

  return mapping;
}

export async function parseEmployeeWorkbook(file: File): Promise<ParsedEmployeeRow[]> {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  const buffer = await file.arrayBuffer();
  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('The workbook does not contain any worksheets.');
  }

  const headerRow = worksheet.getRow(1);
  const headers = headerRow.values as unknown[];
  const mapping = mapHeaders(headers);
  const missingFields = (Object.keys(headerAliases) as EmployeeImportField[]).filter((field) => !mapping.has(field));

  if (missingFields.length > 0) {
    throw new Error(`Missing required columns: ${missingFields.join(', ')}.`);
  }

  const rows: ParsedEmployeeRow[] = [];
  const seenIds = new Map<string, number>();

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const idNumber = normalizeCell(row.getCell(mapping.get('idNumber')!).value);
    const name = normalizeCell(row.getCell(mapping.get('name')!).value);
    const position = normalizeCell(row.getCell(mapping.get('position')!).value);
    const buBranch = normalizeCell(row.getCell(mapping.get('buBranch')!).value);

    if (!idNumber && !name && !position && !buBranch) return;

    const errors: string[] = [];
    if (!idNumber) errors.push('ID Number is required.');
    if (!name) errors.push('Name is required.');
    if (!position) errors.push('Position is required.');
    if (!buBranch) errors.push('BU Branch is required.');

    const duplicateInFile = idNumber ? seenIds.has(idNumber) : false;
    if (duplicateInFile) {
      errors.push(`Duplicate ID Number in uploaded file. First found on row ${seenIds.get(idNumber)}.`);
    } else if (idNumber) {
      seenIds.set(idNumber, rowNumber);
    }

    rows.push({
      rowNumber,
      raw: {
        idNumber,
        name,
        position,
        buBranch,
      },
      idNumber,
      name,
      position,
      buBranch,
      errors,
      warnings: [],
      duplicateInFile,
      duplicateInDatabase: false,
    });
  });

  return rows;
}

export function summarizeImportRows(rows: ParsedEmployeeRow[]) {
  return {
    totalRows: rows.length,
    validRows: rows.filter((row) => row.errors.length === 0).length,
    invalidRows: rows.filter((row) => row.errors.length > 0).length,
    duplicateInFile: rows.filter((row) => row.duplicateInFile).length,
    duplicateInDatabase: rows.filter((row) => row.duplicateInDatabase).length,
  };
}
