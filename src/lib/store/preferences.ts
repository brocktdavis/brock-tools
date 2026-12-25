import { storage } from '#imports';
import type { AnkiDeck, AnkiNoteType } from '@/lib/anki/types';

export interface Preferences {
  defaultDeckId: string;
  defaultNoteTypeId: string;
}

export const cachedDecks = storage.defineItem<AnkiDeck[]>("local:ankiDecks", {
  fallback: [],
  version: 1,
});

export const cachedNoteTypes = storage.defineItem<AnkiNoteType[]>("local:ankiNoteTypes", {
  fallback: [],
  version: 1,
});

export const preferences = storage.defineItem<Preferences>("sync:preferences", {
  fallback: { defaultDeckId: "", defaultNoteTypeId: "" },
  version: 1,
});
