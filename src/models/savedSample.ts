// The shape of ONE reading saved in the browser's history.
// Created by the storage code (src/storage/sampleRepository.ts) and shown by
// the history and comparison screens. See docs/STORAGE.md for the full design.

import type { SpectrumReading } from '../types/spectrum';

export interface SavedSample {
  id: string; // unique name for this saved reading; never repeats, even after a reload
  label: string; // sample name shown to the user, e.g. "Sample 1"
  fileName: string; // original file name, e.g. "field-3.csv"
  source: 'csv'; // only technical sensor files for now; 'image' comes with paper strips
  capturedAt: string; // ISO date of the sample, e.g. "2026-11-20T09:30:00.000Z"
  savedAt: string; // ISO date the reading was saved to history
  notes?: string; // anything the user wrote about the sample
  reading: SpectrumReading; // the parsed data; reading.id is the same as id
}

// What the page passes in when saving. The storage code fills in the rest
// (id, source, savedAt), so the page can't get those wrong.
export interface NewSample {
  label: string;
  fileName: string;
  reading: SpectrumReading;
  capturedAt?: Date; // when the sample was taken; leave out to use "now"
  notes?: string;
}
