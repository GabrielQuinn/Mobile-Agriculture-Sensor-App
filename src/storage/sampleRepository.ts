// Saved-readings history: the ONLY way the rest of the app reads or writes
// the database. See docs/STORAGE.md for the design.
//
// Every function is async (returns a Promise) because the browser's database
// works in the background. Use them with await, e.g.
//   const saved = await saveSample({ label, fileName, reading });
//
// If something goes wrong they throw a StorageError whose message can be
// shown to the user as-is.

import Dexie from 'dexie';
import type { NewSample, SavedSample } from '../models/savedSample';
import { createId } from './createId';
import { db } from './database';
import { readHistoryFile, writeHistoryFile } from './historyFile';
import { StorageError, toStorageError } from './storageErrors';

// The page can import the error classes from here too, e.g.
//   import { saveSample, StorageError } from '../storage/sampleRepository';
export { HistoryImportError, StorageError } from './storageErrors';

// Saves a newly parsed reading to history and returns the saved record,
// including its new id.
export async function saveSample(newSample: NewSample): Promise<SavedSample> {
  const capturedAt = newSample.capturedAt ?? new Date(); // no date given -> now
  if (Number.isNaN(capturedAt.getTime())) {
    throw new StorageError('The sample date is not a valid date.');
  }

  const id = createId();
  const savedSample: SavedSample = {
    id,
    label: newSample.label,
    fileName: newSample.fileName,
    source: 'csv',
    capturedAt: capturedAt.toISOString(),
    savedAt: new Date().toISOString(),
    // Only include notes if there are some, so the record stays tidy.
    ...(newSample.notes !== undefined && { notes: newSample.notes }),
    // Copy the reading and give it the same id as the saved record,
    // so the chart and the history agree on which reading is which.
    reading: { ...newSample.reading, id },
  };

  try {
    await db.samples.add(savedSample);
  } catch (error) {
    throw toStorageError(error);
  }
  return savedSample;
}

// Returns one saved reading, or undefined if there is none with that id.
export async function getSample(id: string): Promise<SavedSample | undefined> {
  try {
    return await db.samples.get(id);
  } catch (error) {
    throw toStorageError(error);
  }
}

// A date range for listing or exporting history. Both ends are included.
// Leave out `from` to start at the oldest reading, or `to` to go up to the newest.
//
// Careful: each end is an exact moment, not a whole day. new Date(2026, 10, 20)
// is midnight at the START of 20 Nov, so readings later that day would be left out.
// To include the whole last day, pass `to: endOfDay(date)`.
export interface DateRange {
  from?: Date;
  to?: Date;
}

// The last moment (23:59:59.999, local time) of the day that `date` falls on.
// Use it for the end of a range: listSamples({ from, to: endOfDay(to) }).
export function endOfDay(date: Date): Date {
  const end = new Date(date); // copy, so the caller's date isn't changed
  end.setHours(23, 59, 59, 999);
  return end;
}

// Returns the saved readings whose sample date (capturedAt) is in the range,
// newest first. With no range, returns every saved reading.
export async function listSamples(range: DateRange = {}): Promise<SavedSample[]> {
  // A date box left empty gives new Date(''), which is not a real date.
  const isInvalid = (date?: Date) => date !== undefined && Number.isNaN(date.getTime());
  if (isInvalid(range.from) || isInvalid(range.to)) {
    throw new StorageError('The date range is not valid.');
  }
  if (range.from && range.to && range.from > range.to) {
    throw new StorageError('The start date is after the end date.');
  }

  // Dates are stored as ISO text, which sorts in time order, so we can
  // compare them as text. minKey/maxKey mean "no limit" on that side.
  const lowest = range.from ? range.from.toISOString() : Dexie.minKey;
  const highest = range.to ? range.to.toISOString() : Dexie.maxKey;

  try {
    return await db.samples
      .where('capturedAt')
      .between(lowest, highest, true, true) // true, true = include both ends
      .reverse() // newest first
      .toArray();
  } catch (error) {
    throw toStorageError(error);
  }
}

// Removes one saved reading. Does nothing if there is no reading with that id.
export async function deleteSample(id: string): Promise<void> {
  try {
    await db.samples.delete(id);
  } catch (error) {
    throw toStorageError(error);
  }
}

// --- Backup (see historyFile.ts for the file format) ---

// Returns the text of a JSON backup of the readings in the range (all by default).
// The page can offer it to the user as a download, e.g. "history-2026-11-29.json".
export async function exportHistory(range: DateRange = {}): Promise<string> {
  return writeHistoryFile(await listSamples(range));
}

// The result of an import, so the page can tell the user what happened.
export interface ImportResult {
  imported: number; // readings added to history
  skipped: number; // readings left out because they were already saved
}

// Imports a JSON backup made by exportHistory.
//   'merge'   = keep current history and add the readings that aren't saved yet
//   'replace' = delete current history first, then add everything in the file
// The whole file is checked first: a bad file throws a HistoryImportError and
// changes nothing.
export async function importHistory(
  jsonText: string,
  mode: 'merge' | 'replace',
): Promise<ImportResult> {
  const samples = readHistoryFile(jsonText); // throws if the file is bad

  try {
    // A transaction means "all or nothing": if anything fails part-way,
    // the database goes back to how it was before.
    // Inside it, only await Dexie calls (db.samples...). Awaiting anything else,
    // like fetch() or a timer, makes the browser end the transaction early.
    return await db.transaction('rw', db.samples, async () => {
      if (mode === 'replace') await db.samples.clear();

      const savedIds = new Set(await db.samples.toCollection().primaryKeys());
      const result: ImportResult = { imported: 0, skipped: 0 };
      const toAdd: SavedSample[] = [];

      samples.forEach((sample) => {
        if (savedIds.has(sample.id)) {
          result.skipped += 1; // already saved (or listed twice in the file)
        } else {
          savedIds.add(sample.id);
          toAdd.push(sample);
          result.imported += 1;
        }
      });

      await db.samples.bulkAdd(toAdd);
      return result;
    });
  } catch (error) {
    throw toStorageError(error);
  }
}
