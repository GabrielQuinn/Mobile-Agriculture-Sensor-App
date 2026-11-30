// Tests for the saved-readings history (src/storage/sampleRepository.ts).
// Run them with: npm run test
//
// These use the real Dexie database on top of "fake-indexeddb", a copy of
// IndexedDB that lives in memory (loaded in src/test/setup.ts). So the tests
// check what really ends up in the database, not just that a function was called.

import Dexie from 'dexie';
import { loadSampleData } from '../Visualization/sampleData';
import type { NewSample } from '../models/savedSample';
import { createId } from './createId';
import { db } from './database';
import {
  deleteSample,
  endOfDay,
  getSample,
  listSamples,
  saveSample,
  StorageError as StorageErrorFromRepository,
} from './sampleRepository';
import { StorageError } from './storageErrors';

// Sample 2 starts with OVRFLW values, so it checks that null is kept.
const [sample1Reading, sample2Reading] = loadSampleData();

// A reading ready to save, with the parts a test doesn't care about filled in.
function makeNewSample(overrides: Partial<NewSample> = {}): NewSample {
  return { label: 'Sample 1', fileName: 'sample-1.csv', reading: sample1Reading, ...overrides };
}

// Start every test with an empty history.
beforeEach(async () => {
  await db.samples.clear();
});

describe('saveSample and getSample', () => {
  it('saves a reading and reads it back unchanged', async () => {
    const saved = await saveSample(makeNewSample({ label: 'Sample 2', reading: sample2Reading }));

    expect(await getSample(saved.id)).toEqual(saved);
    expect(saved.reading.absorbance[0]).toBeNull(); // OVRFLW stays null, never 0
    expect(saved.reading.id).toBe(saved.id);
    expect(saved.reading.wavelengths).toEqual(sample2Reading.wavelengths);
  });

  it('defaults capturedAt and savedAt to now', async () => {
    const saved = await saveSample(makeNewSample());

    expect(Math.abs(Date.parse(saved.capturedAt) - Date.now())).toBeLessThan(1000);
    expect(Math.abs(Date.parse(saved.savedAt) - Date.now())).toBeLessThan(1000);
  });

  it('keeps the sample date and notes the user gave', async () => {
    const saved = await saveSample(
      makeNewSample({ capturedAt: new Date('2026-11-20T09:30:00Z'), notes: 'North field' }),
    );

    expect(saved.capturedAt).toBe('2026-11-20T09:30:00.000Z');
    expect(saved.notes).toBe('North field');
  });

  it('gives every saved reading a different id', async () => {
    const first = await saveSample(makeNewSample());
    const second = await saveSample(makeNewSample());

    expect(first.id).not.toBe(second.id);
  });

  it('returns undefined for an unknown id', async () => {
    expect(await getSample('no-such-id')).toBeUndefined();
  });

  it('rejects a capturedAt that is not a real date', async () => {
    const promise = saveSample(makeNewSample({ capturedAt: new Date('nope') }));

    await expect(promise).rejects.toThrow(StorageError);
    await expect(promise).rejects.toThrow('The sample date is not a valid date.');
  });

  it('reports a full disk as a StorageError', async () => {
    vi.spyOn(db.samples, 'add').mockRejectedValue(new Dexie.QuotaExceededError());

    const promise = saveSample(makeNewSample());

    await expect(promise).rejects.toThrow(StorageError);
    await expect(promise).rejects.toThrow('out of storage space');
  });

  it('reports a full disk hidden inside an aborted save as a StorageError', async () => {
    // Real browsers often report a full disk as "the save was aborted",
    // with the quota error inside it.
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    vi.spyOn(db.samples, 'add').mockRejectedValue(new Dexie.AbortError('aborted', quotaError));

    await expect(saveSample(makeNewSample())).rejects.toThrow('out of storage space');
  });

  it('reports blocked storage (e.g. a private window) as a StorageError', async () => {
    vi.spyOn(db.samples, 'get').mockRejectedValue(new Dexie.MissingAPIError());

    await expect(getSample('any-id')).rejects.toThrow('blocking storage');
  });
});

describe('createId', () => {
  it('falls back to getRandomValues when randomUUID is missing (plain HTTP on a phone)', () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    let ids: string[];
    try {
      ids = Array.from({ length: 100 }, () => createId());
    } finally {
      vi.unstubAllGlobals(); // put the real crypto back, even if createId throws
    }

    expect(new Set(ids).size).toBe(100); // all different
    ids.forEach((id) =>
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
    );
  });
});

describe('listSamples and deleteSample', () => {
  // Saves three readings on different days, out of order on purpose.
  async function saveThreeDays() {
    for (const day of ['2026-11-01', '2026-11-20', '2026-11-10']) {
      await saveSample(makeNewSample({ label: day, capturedAt: new Date(`${day}T00:00:00Z`) }));
    }
  }

  it('lists all readings newest first', async () => {
    await saveThreeDays();

    const labels = (await listSamples()).map((sample) => sample.label);

    expect(labels).toEqual(['2026-11-20', '2026-11-10', '2026-11-01']);
  });

  it('lists only readings inside the range, including both ends', async () => {
    await saveThreeDays();

    const inRange = await listSamples({
      from: new Date('2026-11-10T00:00:00Z'),
      to: new Date('2026-11-20T00:00:00Z'), // exactly the time of the newest reading
    });

    expect(inRange.map((sample) => sample.label)).toEqual(['2026-11-20', '2026-11-10']);
  });

  it('accepts a range with only a start or only an end', async () => {
    await saveThreeDays();

    const fromOnly = await listSamples({ from: new Date('2026-11-15T00:00:00Z') });
    const toOnly = await listSamples({ to: new Date('2026-11-05T00:00:00Z') });

    expect(fromOnly.map((sample) => sample.label)).toEqual(['2026-11-20']);
    expect(toOnly.map((sample) => sample.label)).toEqual(['2026-11-01']);
  });

  it('rejects a range with a date that is not real (e.g. an empty date box)', async () => {
    const promise = listSamples({ from: new Date('') });

    await expect(promise).rejects.toThrow(StorageError);
    await expect(promise).rejects.toThrow('The date range is not valid.');
  });

  it('returns an empty list when nothing is saved', async () => {
    expect(await listSamples()).toEqual([]);
  });

  it('deletes one reading and leaves the others', async () => {
    const kept = await saveSample(makeNewSample({ label: 'kept' }));
    const removed = await saveSample(makeNewSample({ label: 'removed' }));

    await deleteSample(removed.id);

    expect(await getSample(removed.id)).toBeUndefined();
    expect(await listSamples()).toEqual([kept]);
  });
});

describe('date range helpers and checks', () => {
  it('rejects a range whose start is after its end', async () => {
    const promise = listSamples({
      from: new Date('2026-11-20T00:00:00Z'),
      to: new Date('2026-11-10T00:00:00Z'),
    });

    await expect(promise).rejects.toThrow(StorageError);
    await expect(promise).rejects.toThrow('The start date is after the end date.');
  });

  it('endOfDay moves a date to the last moment of that day (local time)', () => {
    const end = endOfDay(new Date(2026, 10, 20, 9, 30)); // 20 Nov 2026, 9:30 am

    expect(end).toEqual(new Date(2026, 10, 20, 23, 59, 59, 999));
  });

  it('includes readings from later in the day when `to` is endOfDay', async () => {
    const evening = await saveSample(makeNewSample({ capturedAt: new Date(2026, 10, 20, 18, 0) }));

    const upToMidnight = await listSamples({ to: new Date(2026, 10, 20) });
    const wholeDay = await listSamples({ to: endOfDay(new Date(2026, 10, 20)) });

    expect(upToMidnight).toEqual([]); // `to` on its own is an exact moment
    expect(wholeDay).toEqual([evening]);
  });
});

describe('error messages', () => {
  it('can import the error classes from the repository file', () => {
    expect(StorageErrorFromRepository).toBe(StorageError);
  });

  it('asks the user to reload when another tab closed or upgraded the database', async () => {
    vi.spyOn(db.samples, 'get').mockRejectedValueOnce(new Dexie.DatabaseClosedError());
    await expect(getSample('any-id')).rejects.toThrow('Reload the page');

    vi.spyOn(db.samples, 'get').mockRejectedValueOnce(new Dexie.VersionError());
    await expect(getSample('any-id')).rejects.toThrow('Reload the page');
  });

  it('still reports blocked storage when it arrives as a closed database', async () => {
    const closed = new Dexie.DatabaseClosedError('closed', new Dexie.MissingAPIError());
    vi.spyOn(db.samples, 'get').mockRejectedValue(closed);

    await expect(getSample('any-id')).rejects.toThrow('blocking storage');
  });

  it('finds a full disk inside a failed bulk save', async () => {
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    vi.spyOn(db.samples, 'add').mockRejectedValue(new Dexie.BulkError('failed', { 0: quotaError }));

    await expect(saveSample(makeNewSample())).rejects.toThrow('out of storage space');
  });
});
