import { parseData } from '../services/parseData';
import type { SpectrumReading } from '../types/spectrum';
import csv1 from '../assets/sample-data-1.csv?raw';
import csv2 from '../assets/sample-data-2.csv?raw';

export function loadSampleData(): SpectrumReading[] {
  return [
    parseData(csv1, 'sample1', 'Sample 1'),
    parseData(csv2, 'sample2', 'Sample 2'),
  ];
}
