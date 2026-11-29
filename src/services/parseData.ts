import * as Papa from 'papaparse';
import type { SpectrumReading } from '../types/spectrum';

export function parseData(csv: string, id: string, label: string): SpectrumReading {

  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });

  const wavelengths: number[] = [];
  const absorbance: (number | null)[] = [];

  result.data.forEach((row) => {
    wavelengths.push(Number(row['Wavelength (nm)']));

    const value = row[label];

    absorbance.push(
      value === 'OVRFLW' || value === undefined || value === ''
        ? null
        : Number(value)
    );
  });

  return { id, label, wavelengths, absorbance };
}
