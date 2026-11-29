// The app's database: IndexedDB (built into every browser), used through Dexie,
// a small library that makes IndexedDB easier to work with.
//
// Everything is stored on the user's own device. Nothing is sent to a server.
//
// Only code in src/storage should import this file. Pages and components use
// the functions in sampleRepository.ts instead.

import Dexie, { type EntityTable } from 'dexie';
import type { SavedSample } from '../models/savedSample';

// Name of the database in the browser (visible in DevTools > Application > IndexedDB).
const DATABASE_NAME = 'excalisys-sensor-app';

// Increase this whenever the stores below change, and add a new
// this.version(...) block for it so existing users' data is upgraded.
export const DB_VERSION = 1;

class AppDatabase extends Dexie {
  // One saved reading per row, looked up by its id.
  samples!: EntityTable<SavedSample, 'id'>;

  constructor() {
    super(DATABASE_NAME);

    // Version 1: one store, "samples".
    // 'id' is the key; capturedAt and label are indexed so history can be
    // filtered by date and searched by name quickly. Other fields are stored
    // but not indexed.
    this.version(DB_VERSION).stores({
      samples: 'id, capturedAt, label',
    });
  }
}

export const db = new AppDatabase();
