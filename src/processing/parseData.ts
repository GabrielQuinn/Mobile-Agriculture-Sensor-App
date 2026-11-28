// turns the text of one lab CSV file into a SpectrumReading 

import * as Papa from "papaparse";
import type { SpectrumReading } from "../types/spectrum";

// csv = the whole file as text
// id = unique name for this reading 
// label = the sample column's header 
export function parseData(csv: string, id: string, label: string): SpectrumReading {

    // split the text into rows. header: true uses the first line as column names
    // so each row becomes {"Wavelenght (nm)": "230" , "Sample 1": "2.586"}

  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true, // ignore blank lines (e.g. at the end of the file)

  });

  const wavelengths: number[] = [];
  const absorbance: (number | null)[] = [];

  result.data.forEach((row) => {

    // Text "230" -> number 230
    wavelengths.push(Number(row['Wavelength (nm)']));

    // OVRFLW or a missing value becomes null; anything else becomes a number.
    const value = row[label];
    absorbance.push(
      value === 'OVRFLW' || value === undefined || value === '' ? null : Number(value)
    );
  });

  return { id, label, wavelengths, absorbance };
}