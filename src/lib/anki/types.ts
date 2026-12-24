export interface AnkiDeck {
  id: string;
  name: string;
  // Anki also sends kind and presetId
}

export interface AnkiNoteType {
  id: string;
  name: string;
}

export interface AnkiSearchNoteResponse {
  ids: string[];
  nextCursor: string | null;
}

export interface NoteInfo {
  deckName: string;
  modelName: string;
  fields: object;
}
