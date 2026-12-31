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

/** From notes.getMany. Field values are HTML. */
export interface AnkiNote {
  id: string;
  fields: Record<string, string>;
}

/** From notes.create */
export interface AnkiCreatedNote {
  noteId: string;
  cardIds: string[];
}

/** A reason that Anki won't create a note, e.g. type "duplicate" or "emptyFirstField". */
export interface AnkiNoteIssue {
  type: string;
  message: string;
}

/** The error object in an Anki reply. */
export interface AnkiRpcError {
  code: number;
  message: string;
  data?: { type: string; details?: { issues?: AnkiNoteIssue[] } };
}

/** From operations.get, for work that Anki does in the background. */
export interface AnkiOperation<T> {
  state: "queued" | "running" | "succeeded" | "failed" | "cancelled";
  result?: T;
  error?: AnkiRpcError;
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
