// Tests for the JSON history backup: exportHistory and importHistory
// (src/storage/sampleRepository.ts) and the file checks in historyFile.ts.
// Run them with: npm run test

import Dexie from 'dexie';
import { loadSampleData } from '../Visualization/sampleData';
import type { NewSample } from '../models/savedSample';
import { db } from './database';
import { HISTORY_SCHEMA_VERSION } from './historyFile';
import {
  exportHistory,
  getSample,
  importHistory,
  listSamples,
  saveSample,
} from './sampleRepository';
import { HistoryImportError } from './storageErrors';

// Sample 2 starts with OVRFLW values, so it checks that null survives a backup.
const [sample1Reading, sample2Reading] = loadSampleData();

function makeNewSample(overrides: Partial<NewSample> = {}): NewSample {
  return { label: 'Sample 1', fileName: 'sample-1.csv', reading: sample1Reading, ...overrides };
}

// Saves two readings on different days and returns them, newest first.
async function saveTwoReadings() {
  const older = await saveSample(
    makeNewSample({ capturedAt: new Date('2026-11-01T00:00:00Z'), notes: 'first visit' }),
  );
  const newer = await saveSample(
    makeNewSample({
      label: 'Sample 2',
      fileName: 'sample-2.csv',
      reading: sample2Reading,
      capturedAt: new Date('2026-11-20T00:00:00Z'),
    }),
  );
  return [newer, older];
}

// Builds a backup file's text by hand, for the "bad file" tests.
function backupText(samples: unknown[], schemaVersion = HISTORY_SCHEMA_VERSION): string {
  return JSON.stringify({ schemaVersion, exportedAt: new Date().toISOString(), samples });
}

beforeEach(async () => {
  await db.samples.clear();
});

describe('exportHistory and importHistory', () => {
  it('round-trips history through export and import', async () => {
    const saved = await saveTwoReadings();
    const fileText = await exportHistory();
    await db.samples.clear(); // e.g. the user cleared their browser data

    const result = await importHistory(fileText, 'merge');

    expect(result).toEqual({ imported: 2, skipped: 0 });
    expect(await listSamples()).toEqual(saved);
    expect((await listSamples())[0].reading.absorbance[0]).toBeNull(); // OVRFLW kept
  });

  it('writes the schema version and export date into the file', async () => {
    await saveTwoReadings();

    const file = JSON.parse(await exportHistory());

    expect(file.schemaVersion).toBe(1);
    expect(Math.abs(Date.parse(file.exportedAt) - Date.now())).toBeLessThan(1000);
    expect(file.samples).toHaveLength(2);
  });

  it('export respects the date range', async () => {
    await saveTwoReadings();

    const file = JSON.parse(await exportHistory({ from: new Date('2026-11-15T00:00:00Z') }));

    expect(file.samples.map((sample: { label: string }) => sample.label)).toEqual(['Sample 2']);
  });

  it('stores imported dates in the same format as saved ones, so date ranges still work', async () => {
    const [newer] = await saveTwoReadings();
    await db.samples.clear();
    // 11:30 pm on 20 Nov in Ontario is already 21 Nov in UTC.
    const edited = { ...newer, capturedAt: '2026-11-20T23:30:00-05:00', savedAt: '2026-11-20' };

    await importHistory(backupText([edited]), 'merge');

    const inRange = await listSamples({ from: new Date('2026-11-21T00:00:00Z') });
    expect(inRange.map((sample) => sample.capturedAt)).toEqual(['2026-11-21T04:30:00.000Z']);
    expect(inRange[0].savedAt).toBe('2026-11-20T00:00:00.000Z');
  });

  it('drops fields the app does not know about', async () => {
    const [newer] = await saveTwoReadings();
    await db.samples.clear();
    const withExtras = { ...newer, extra: 'x', reading: { ...newer.reading, junk: 1 } };

    await importHistory(backupText([withExtras]), 'merge');

    expect(await getSample(newer.id)).toEqual(newer); // no 'extra' or 'junk'
  });

  it('merge skips readings that are already saved', async () => {
    await saveTwoReadings();
    const fileText = await exportHistory();

    expect(await importHistory(fileText, 'merge')).toEqual({ imported: 0, skipped: 2 });
    expect(await listSamples()).toHaveLength(2);
  });

  it('replace removes readings that are not in the file', async () => {
    const [newer] = await saveTwoReadings();
    const fileText = await exportHistory({ from: new Date('2026-11-15T00:00:00Z') });

    expect(await importHistory(fileText, 'replace')).toEqual({ imported: 1, skipped: 0 });
    expect(await listSamples()).toEqual([newer]);
  });

  it('counts a reading that appears twice in the same file once', async () => {
    const [newer] = await saveTwoReadings();
    await db.samples.clear();

    const result = await importHistory(backupText([newer, newer]), 'merge');

    expect(result).toEqual({ imported: 1, skipped: 1 });
  });
});

describe('importHistory rejects bad files', () => {
  it('rejects text that is not JSON (e.g. a CSV picked by mistake)', async () => {
    const promise = importHistory('Wavelength (nm),Sample 1\n230,2.856', 'merge');

    await expect(promise).rejects.toThrow(HistoryImportError);
    await expect(promise).rejects.toThrow('This is not a history backup file.');
  });

  it('rejects JSON that is not a backup file', async () => {
    await expect(importHistory('{}', 'merge')).rejects.toThrow(
      'This is not a history backup file.',
    );
  });

  it('rejects a schema version below 1', async () => {
    for (const badVersion of [0, -3]) {
      await expect(importHistory(backupText([], badVersion), 'merge')).rejects.toThrow(
        'This is not a history backup file.',
      );
    }
  });

  it('rejects a backup made by a newer version of the app', async () => {
    await expect(importHistory(backupText([], 2), 'merge')).rejects.toThrow(
      'This backup was made by a newer version of the app.',
    );
  });

  it('rejects a reading whose lists have different lengths', async () => {
    const [newer] = await saveTwoReadings();
    const damaged = { ...newer, reading: { ...newer.reading, absorbance: [1, 2] } };

    await expect(importHistory(backupText([damaged]), 'merge')).rejects.toThrow(
      'This backup file is damaged (sample 1).',
    );
  });

  it('rejects an absorbance value that is text', async () => {
    const [newer, older] = await saveTwoReadings();
    const absorbance = [...older.reading.absorbance];
    absorbance[3] = '2.5' as unknown as number;
    const damaged = { ...older, reading: { ...older.reading, absorbance } };

    await expect(importHistory(backupText([newer, damaged]), 'merge')).rejects.toThrow(
      'This backup file is damaged (sample 2).',
    );
  });

  it('rejects a reading with a date that is not a real date', async () => {
    const [newer] = await saveTwoReadings();

    await expect(
      importHistory(backupText([{ ...newer, capturedAt: 'yesterday' }]), 'merge'),
    ).rejects.toThrow('This backup file is damaged (sample 1).');
  });

  it('a rejected replace import leaves history untouched', async () => {
    const saved = await saveTwoReadings();

    await expect(importHistory(backupText([{ id: 'x' }]), 'replace')).rejects.toThrow(
      HistoryImportError,
    );
    expect(await listSamples()).toEqual(saved);
  });

  it('a replace import that fails while saving leaves history untouched', async () => {
    const saved = await saveTwoReadings();
    const fileText = await exportHistory({ from: new Date('2026-11-15T00:00:00Z') });
    vi.spyOn(db.samples, 'bulkAdd').mockRejectedValue(new Dexie.QuotaExceededError());

    await expect(importHistory(fileText, 'replace')).rejects.toThrow('out of storage space');
    vi.restoreAllMocks();
    expect(await listSamples()).toEqual(saved); // the clear() was undone too
  });
});
