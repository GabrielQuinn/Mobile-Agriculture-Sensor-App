// Reads a sensor CSV file the user picked and turns it into a SpectrumReading.
//
// This code comes from Neel's upload demo page. It was moved here so the
// So Sweet screens (src/App.tsx) can use it, and so the page itself doesn't
// read or parse files (see docs/ARCHITECTURE.md).

import type { SpectrumReading } from '../types/spectrum';
import { parseData, ParseDataError } from './parseData';

// Gives every loaded file its own id: "file-1", "file-2", ...
// (We don't use crypto.randomUUID because it only works on HTTPS or localhost,
// so it breaks when testing on a phone over the local network.)
let readingCounter = 0;
function createReadingId(): string {
  readingCounter += 1;
  return `file-${readingCounter}`;
}

// Reads one chosen file and parses it with Gabriel's parseData.
// No label is passed, so the sample column's header (e.g. "Sample 1") becomes the label.
export async function readAndParseFile(file: File): Promise<SpectrumReading> {
  const fileText = await file.text(); // whole file as text
  return parseData(fileText, createReadingId());
}

// Turns a failed file into a message the user can act on, e.g.
// "data.csv: The file has no "Wavelength (nm)" column."
export function describeUploadError(file: File, error: unknown): string {
  if (error instanceof ParseDataError) return `${file.name}: ${error.message}`;
  return `${file.name}: the file could not be read.`;
}
