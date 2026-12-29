import { storage } from '#imports';

import type { WordEntry } from '@/lib/naver';

/** The part of a dictionary entry that a note field is filled from. */
export type WordEntryKey = keyof WordEntry;

/** A note type set up for export, with what fills each of its fields. */
export interface NoteTypePreference {
  id: string;
  name: string;
  /** In Anki's field order. A null `entryKey` leaves the field empty. */
  fieldMappings: { ankiFieldName: string; entryKey: WordEntryKey | null }[];
}

export interface Preferences {
  defaultDeckId: string;
  defaultNoteTypeId: string;
  /** Keyed by Anki's note type id. */
  noteTypesById: Record<string, NoteTypePreference>;
}

export const preferences = storage.defineItem<Preferences>("sync:preferences", {
  fallback: { defaultDeckId: "", defaultNoteTypeId: "", noteTypesById: {} },
  version: 1,
});

/** Saves the given preferences and keeps the rest as they are. */
export const updatePreferences = async (changes: Partial<Preferences>) => {
  await preferences.setValue({ ...(await preferences.getValue()), ...changes });
};
