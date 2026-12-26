import type { AnkiDeck, AnkiNoteType } from '@/lib/anki/types';

export const cachedDecks = storage.defineItem<AnkiDeck[]>("local:ankiDecks", {
  fallback: [],
  version: 1,
});

export const cachedNoteTypes = storage.defineItem<AnkiNoteType[]>("local:ankiNoteTypes", {
  fallback: [],
  version: 1,
});
