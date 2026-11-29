// Turns the text of one lab CSV file into a SpectrumReading.
//
// A lab file looks like this (first line = column names):
//   Wavelength (nm),Sample 1
//   230,2.856
//   240,OVRFLW      <- the instrument went off scale, so there is no valid number
//
// Some exports also have extra empty columns at the end of each line; those are ignored.

import * as Papa from 'papaparse';
import type { SpectrumReading } from '../types/spectrum';

// Name of the first column in every lab file.
const WAVELENGTH_COLUMN = 'Wavelength (nm)';

// What the instrument writes when a reading is off scale.
const OFF_SCALE_MARKER = 'OVRFLW';

// The error thrown when a file can't be used. Its message is written for the user,
// so the upload page can show it on screen as-is.
export class ParseDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParseDataError';
  }
}

// csvText = the whole file as text
// id      = unique name for this reading (chosen by whoever calls this)
// label   = the sample column's header, e.g. "Sample 1". Optional: if left out,
//           the second column's header is used, so uploaded files work without
//           knowing their column name in advance.
export function parseData(csvText: string, id: string, label?: string): SpectrumReading {
  // Split the text into rows. header: true uses the first line as column names,
  // so each row becomes { "Wavelength (nm)": "230", "Sample 1": "2.856" }.
  const parsedCsv = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true, // ignore blank lines (e.g. at the end of the file)
  });

  // --- Check the file's shape before reading any rows ---

  const columnNames = parsedCsv.meta.fields ?? [];
  if (!columnNames.includes(WAVELENGTH_COLUMN)) {
    throw new ParseDataError(`The file has no "${WAVELENGTH_COLUMN}" column.`);
  }

  // The column that holds the absorbance values.
  const sampleColumn = label ?? columnNames[1];
  if (!sampleColumn || !columnNames.includes(sampleColumn)) {
    throw new ParseDataError(
      label ? `The file has no "${label}" column.` : 'The file has no sample column.',
    );
  }

  if (parsedCsv.data.length === 0) {
    throw new ParseDataError('The file contains no measurements.');
  }

  // --- Read every row into two lists of the same length ---

  const wavelengths: number[] = [];
  const absorbance: (number | null)[] = [];

  parsedCsv.data.forEach((row, rowIndex) => {
    const rowNumber = rowIndex + 1; // for error messages: the first data row is row 1

    // Text "230" -> number 230
    const wavelengthText = row[WAVELENGTH_COLUMN];
    const wavelength = Number(wavelengthText);
    if (wavelengthText === '' || !Number.isFinite(wavelength)) {
      throw new ParseDataError(`Row ${rowNumber}: wavelength "${wavelengthText}" is not a number.`);
    }

    // Each wavelength must be bigger than the one before it.
    // This is our assumption until the lab confirms it (docs/SCIENTIFIC_OPEN_ITEMS.md).
    const previousWavelength = wavelengths[wavelengths.length - 1];
    if (wavelengths.length > 0 && wavelength <= previousWavelength) {
      throw new ParseDataError(`Row ${rowNumber}: wavelengths must increase from row to row.`);
    }
    wavelengths.push(wavelength);

    // OVRFLW or a missing value becomes null; anything else becomes a number.
    // null (not 0) means "no valid reading", so the chart leaves a gap there.
    const absorbanceText = row[sampleColumn];
    const absorbanceValue =
      absorbanceText === OFF_SCALE_MARKER || absorbanceText === undefined || absorbanceText === ''
        ? null
        : Number(absorbanceText);
    if (absorbanceValue !== null && !Number.isFinite(absorbanceValue)) {
      throw new ParseDataError(`Row ${rowNumber}: absorbance "${absorbanceText}" is not a number.`);
    }
    absorbance.push(absorbanceValue);
  });

  return { id, label: sampleColumn, wavelengths, absorbance };
}
