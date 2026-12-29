import { defineExtensionMessaging } from "@webext-core/messaging";
import type { AnkiCreatedNote, AnkiNoteTypeDetails } from "./anki/types";

export interface CreateNoteRequest {
  noteTypeId: string;
  deckId: string;
  fields: Record<string, string>;
}

/** Messages handled by the background script. */
interface ProtocolMap {
  /** Reloads the cached decks and note types from Anki. Rejects if Anki can't be reached. */
  refreshAnkiCache(): void;
  getNoteType(noteTypeId: string): AnkiNoteTypeDetails;
  createNote(request: CreateNoteRequest): AnkiCreatedNote;
}

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>();
