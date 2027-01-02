import { storage } from '#imports';

import type { WordEntry } from '@/lib/naver';

/** What a note field is filled from: a part of the dictionary entry, or audio of its word. */
export type WordEntryKey = keyof WordEntry | "audio";

/** Which part of a dictionary entry fills one Anki field. */
export interface AnkiFieldMapping {
  ankiFieldName: string;
  /** Null leaves the field empty. */
  entryKey: WordEntryKey | null;
}

/** A note type set up for export, with what fills each of its fields. */
export interface NoteTypePreference {
  id: string;
  name: string;
  /** In Anki's field order. */
  fieldMappings: AnkiFieldMapping[];
}

export interface Preferences {
  defaultDeckId: string;
  defaultNoteTypeId: string;
  /** Keyed by Anki's note type id. */
  noteTypesById: Record<string, NoteTypePreference>;
}

/** Picking a note type in the popup saves it with every field empty, which isn't worth exporting. */
export const isSetUp = (noteType: NoteTypePreference | undefined) =>
  noteType?.fieldMappings.some(({ entryKey }) => entryKey !== null) ?? false;

export const preferences = storage.defineItem<Preferences>("sync:preferences", {
  fallback: { defaultDeckId: "", defaultNoteTypeId: "", noteTypesById: {} },
  version: 1,
});

/** Chosen by the user; words are added to the end to get their audio. Empty means no audio. */
export const audioBaseUrl = storage.defineItem<string>("local:audioBaseUrl", {
  fallback: "",
  version: 1,
});

/** Saves the given preferences and keeps the rest as they are. */
export const updatePreferences = async (changes: Partial<Preferences>) => {
  await preferences.setValue({ ...(await preferences.getValue()), ...changes });
};

/** Adds or replaces one note type's setup and keeps the others. */
export const saveNoteTypePreference = async (noteType: NoteTypePreference) => {
  const { noteTypesById } = await preferences.getValue();
  await updatePreferences({ noteTypesById: { ...noteTypesById, [noteType.id]: noteType } });
};
