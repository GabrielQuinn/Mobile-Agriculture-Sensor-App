// The two example files from the lab, ready to draw.
// Handy for demos and tests when you don't have a file to upload.

import { parseData } from '../services/parseData';
import type { SpectrumReading } from '../types/spectrum';
// "?raw" tells Vite to import the file's contents as plain text.
import sample1CsvText from '../assets/sample-data-1.csv?raw';
import sample2CsvText from '../assets/sample-data-2.csv?raw';

// Parses both sample files and returns them as readings.
export function loadSampleData(): SpectrumReading[] {
  return [
    parseData(sample1CsvText, 'sample1', 'Sample 1'),
    parseData(sample2CsvText, 'sample2', 'Sample 2'),
  ];
}
