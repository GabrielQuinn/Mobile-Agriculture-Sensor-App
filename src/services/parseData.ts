import * as Papa from 'papaparse';
import type { SpectrumReading } from '../types/spectrum';

const WAVELENGTH_HEADER = 'Wavelength (nm)';

/** Thrown when a file is not a valid spectrum export. The message is safe to show to users. */
export class ParseDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParseDataError';
  }
}

/**
 * Parses one lab spectrum CSV ("Wavelength (nm)" column + one sample column).
 * OVRFLW and blank cells become null. If no label is given, the sample column's
 * header is used, so uploaded files work without knowing their column name.
 */
export function parseData(csv: string, id: string, label?: string): SpectrumReading {
  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });

  // Check the file's shape before reading any rows.
  const fields = result.meta.fields ?? [];
  if (!fields.includes(WAVELENGTH_HEADER)) {
    throw new ParseDataError(`The file has no "${WAVELENGTH_HEADER}" column.`);
  }
  const column = label ?? fields[1];
  if (!column || !fields.includes(column)) {
    throw new ParseDataError(
      label ? `The file has no "${label}" column.` : 'The file has no sample column.',
    );
  }
  if (result.data.length === 0) {
    throw new ParseDataError('The file contains no measurements.');
  }

  const wavelengths: number[] = [];
  const absorbance: (number | null)[] = [];

  result.data.forEach((row, i) => {
    const wavelength = Number(row[WAVELENGTH_HEADER]);
    if (row[WAVELENGTH_HEADER] === '' || !Number.isFinite(wavelength)) {
      throw new ParseDataError(
        `Row ${i + 1}: wavelength "${row[WAVELENGTH_HEADER]}" is not a number.`,
      );
    }
    // Assumption pending lab confirmation (docs/SCIENTIFIC_OPEN_ITEMS.md).
    if (wavelengths.length > 0 && wavelength <= wavelengths[wavelengths.length - 1]) {
      throw new ParseDataError(`Row ${i + 1}: wavelengths must increase from row to row.`);
    }
    wavelengths.push(wavelength);

    const value = row[column];

    const reading =
      value === 'OVRFLW' || value === undefined || value === '' ? null : Number(value);
    if (reading !== null && !Number.isFinite(reading)) {
      throw new ParseDataError(`Row ${i + 1}: absorbance "${value}" is not a number.`);
    }
    absorbance.push(reading);
  });

  return { id, label: column, wavelengths, absorbance };
}
