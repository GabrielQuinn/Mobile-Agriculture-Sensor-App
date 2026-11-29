// Saved-readings history: the ONLY way the rest of the app reads or writes
// the database. See docs/STORAGE.md for the design.
//
// Every function is async (returns a Promise) because the browser's database
// works in the background. Use them with await, e.g.
//   const saved = await saveSample({ label, fileName, reading });
//
// If something goes wrong they throw a StorageError whose message can be
// shown to the user as-is.

import type { NewSample, SavedSample } from '../models/savedSample';
import { createId } from './createId';
import { db } from './database';
import { StorageError, toStorageError } from './storageErrors';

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
