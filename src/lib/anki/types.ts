export interface AnkiDeck {
  id: string;
  name: string;
  // Anki also sends kind and presetId
}

/** From noteTypes.list */
export interface AnkiNoteType {
  id: string;
  name: string;
}

/** From noteTypes.get */
export interface AnkiNoteTypeDetails extends AnkiNoteType {
  fields: { name: string }[];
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
