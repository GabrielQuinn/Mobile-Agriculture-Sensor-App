// The history backup file: a JSON file the user saves on their own device and
// can import again later (for example after clearing browser data).
//
// A backup file looks like this:
//   {
//     "schemaVersion": 1,
//     "exportedAt": "2026-11-29T15:00:00.000Z",
//     "samples": [ { "id": "...", "label": "Sample 1", "reading": { ... } }, ... ]
//   }
//
// This file only builds and checks the text. Reading and writing the database
// happens in sampleRepository.ts (exportHistory and importHistory).

import type { SavedSample } from '../models/savedSample';
import { HistoryImportError } from './storageErrors';

// Increase this whenever the backup format changes. Older files can then be
// recognised (and upgraded) when they are imported.
export const HISTORY_SCHEMA_VERSION = 1;

export interface HistoryFile {
  schemaVersion: number; // which backup format this file uses
  exportedAt: string; // ISO date the backup was made
  samples: SavedSample[];
}

// Turns saved readings into the text of a backup file.
// The 2-space indent makes the file readable if someone opens it.
export function writeHistoryFile(samples: SavedSample[]): string {
  const file: HistoryFile = {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    samples,
  };
  return JSON.stringify(file, null, 2);
}

// Checks the text of a backup file and returns its saved readings.
// Throws a HistoryImportError (message written for the user) if anything is wrong.
// Every reading is checked BEFORE anything is imported, so a bad file changes nothing.
export function readHistoryFile(jsonText: string): SavedSample[] {
  let file: unknown;
  try {
    file = JSON.parse(jsonText);
  } catch {
    throw new HistoryImportError('This is not a history backup file.'); // e.g. a CSV
  }

  if (!isObject(file) || !isWholeNumber(file.schemaVersion) || !Array.isArray(file.samples)) {
    throw new HistoryImportError('This is not a history backup file.');
  }
  if (file.schemaVersion > HISTORY_SCHEMA_VERSION) {
    throw new HistoryImportError('This backup was made by a newer version of the app.');
  }

  file.samples.forEach((sample, index) => {
    if (!isSavedSample(sample)) {
      // index + 1 so the first reading is "sample 1", not "sample 0".
      throw new HistoryImportError(`This backup file is damaged (sample ${index + 1}).`);
    }
  });
  // Rewrite every date the same way the app saves them (UTC, e.g. "2026-11-21T04:30:00.000Z").
  // The history is filtered by comparing dates as text, which only works if they
  // all use this one format. A hand-edited file might say "2026-11-20" instead.
  return (file.samples as SavedSample[]).map((sample) => ({
    ...sample,
    capturedAt: new Date(sample.capturedAt).toISOString(),
    savedAt: new Date(sample.savedAt).toISOString(),
  }));
}

// --- Small checks used above ---
// JSON from a file could contain anything, so each field is checked by hand.

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWholeNumber(value: unknown): value is number {
  return Number.isInteger(value);
}

function isRealNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isDateText(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

// Does this look exactly like a SavedSample (src/models/savedSample.ts)?
function isSavedSample(value: unknown): boolean {
  if (!isObject(value)) return false;

  const hasValidDetails =
    typeof value.id === 'string' &&
    value.id !== '' &&
    typeof value.label === 'string' &&
    typeof value.fileName === 'string' &&
    value.source === 'csv' &&
    isDateText(value.capturedAt) &&
    isDateText(value.savedAt) &&
    (value.notes === undefined || typeof value.notes === 'string');

  return hasValidDetails && isReading(value.reading, value.id as string);
}

// Does this look like a SpectrumReading (src/types/spectrum.ts) with the given id?
function isReading(value: unknown, id: string): boolean {
  if (!isObject(value)) return false;
  const { wavelengths, absorbance, peak } = value;

  return (
    value.id === id &&
    typeof value.label === 'string' &&
    Array.isArray(wavelengths) &&
    wavelengths.every(isRealNumber) &&
    Array.isArray(absorbance) &&
    absorbance.length === wavelengths.length && // one absorbance per wavelength
    absorbance.every((reading) => reading === null || isRealNumber(reading)) && // null = OVRFLW
    (peak === undefined ||
      (isObject(peak) && isRealNumber(peak.wavelength) && isRealNumber(peak.absorbance)))
  );
}
