import { defineExtensionMessaging } from "@webext-core/messaging";

export interface CreateNoteRequest {
  noteTypeId: string;
  deckId: string;
  fields: Record<string, string | null>;
}

/** Messages handled by the background script. */
interface ProtocolMap {
  /** Reloads the cached decks and note types from Anki. Rejects if Anki can't be reached. */
  refreshAnkiCache(): void;
  createNote(request: CreateNoteRequest): unknown;
}

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>();
